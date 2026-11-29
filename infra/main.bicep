// =============================================================================
// DoaFácil — Infraestrutura como código (Azure Bicep)
// Cria todos os recursos do diagrama de implantação dentro do resource group.
//
// Uso:
//   az group create -n rg-doafacil -l brazilsouth
//   az deployment group create -g rg-doafacil -f infra/main.bicep \
//      -p infra/main.parameters.json -p postgresAdminPassword='<senha forte>'
// =============================================================================

targetScope = 'resourceGroup'

@description('Prefixo dos nomes dos recursos')
param projeto string = 'doafacil'

@description('Região principal (dados no Brasil — LGPD)')
param local string = resourceGroup().location

@description('Região do PostgreSQL (dados). Pode ser diferente da região da API quando a assinatura não tem cota nas duas no mesmo lugar')
param localBanco string = local

@description('Static Web Apps não existe em brazilsouth; o conteúdo é servido por CDN global de qualquer forma')
param localStaticWebApp string = 'eastus2'

@description('Usuário administrador do PostgreSQL')
param postgresAdminUser string = 'doafaciladmin'

@secure()
@description('Senha do administrador do PostgreSQL (informada no deploy, nunca versionada)')
param postgresAdminPassword string

@secure()
@description('Segredo de assinatura dos tokens JWT (se vazio, é gerado um)')
param jwtSecret string = newGuid()

@description('E-mail que recebe os alertas do Azure Monitor')
param emailAlertas string

@description('Origens liberadas no CORS da API além do Static Web App')
param origensExtras array = []

@description('gratuito = planos sem custo da conta gratuita (App Service F1, sem alertas pagos); padrao = B1 com Always On, health check e alertas')
@allowed([ 'gratuito', 'padrao' ])
param perfil string = 'padrao'

var gratuito = perfil == 'gratuito'

var sufixo = uniqueString(resourceGroup().id)
var tags = {
  projeto: 'DoaFacil'
  disciplina: 'Pratica Extensionista IV'
  gerenciadoPor: 'bicep'
}
var ambientes = [
  { nome: 'staging', banco: 'doafacil_stg', nodeEnv: 'staging' }
  { nome: 'prod', banco: 'doafacil_db', nodeEnv: 'production' }
]

// ---------------------------------------------------------------------------
// Observabilidade: Log Analytics + Application Insights
// ---------------------------------------------------------------------------
resource logs 'Microsoft.OperationalInsights/workspaces@2023-09-01' = {
  name: 'log-${projeto}'
  location: local
  tags: tags
  properties: {
    sku: { name: 'PerGB2018' }
    retentionInDays: 30
    workspaceCapping: { dailyQuotaGb: 1 } // teto de ingestão para não estourar o crédito
  }
}

resource appInsights 'Microsoft.Insights/components@2020-02-02' = {
  name: 'appi-${projeto}'
  location: local
  kind: 'web'
  tags: tags
  properties: {
    Application_Type: 'web'
    WorkspaceResourceId: logs.id
    RetentionInDays: 30
  }
}

// ---------------------------------------------------------------------------
// Banco: Azure Database for PostgreSQL – Flexible Server (B1ms)
// ---------------------------------------------------------------------------
resource postgres 'Microsoft.DBforPostgreSQL/flexibleServers@2023-12-01-preview' = {
  name: 'psql-${projeto}-${sufixo}-${localBanco}'
  location: localBanco
  tags: tags
  sku: { name: 'Standard_B1ms', tier: 'Burstable' }
  properties: {
    version: '16'
    administratorLogin: postgresAdminUser
    administratorLoginPassword: postgresAdminPassword
    storage: { storageSizeGB: 32, autoGrow: 'Disabled' }
    backup: { backupRetentionDays: 7, geoRedundantBackup: 'Disabled' }
    highAvailability: { mode: 'Disabled' }
    network: { publicNetworkAccess: 'Enabled' }
    authConfig: { activeDirectoryAuth: 'Disabled', passwordAuth: 'Enabled' }
  }
}

// Somente serviços da própria Azure (App Service) podem conectar.
// O IP do desenvolvedor é liberado manualmente e de forma temporária quando preciso.
resource pgFirewallAzure 'Microsoft.DBforPostgreSQL/flexibleServers/firewallRules@2023-12-01-preview' = {
  parent: postgres
  name: 'AllowAzureServices'
  properties: { startIpAddress: '0.0.0.0', endIpAddress: '0.0.0.0' }
}

resource pgTls 'Microsoft.DBforPostgreSQL/flexibleServers/configurations@2023-12-01-preview' = {
  parent: postgres
  name: 'require_secure_transport'
  properties: { value: 'ON', source: 'user-override' }
}

resource bancos 'Microsoft.DBforPostgreSQL/flexibleServers/databases@2023-12-01-preview' = [for a in ambientes: {
  parent: postgres
  name: a.banco
  properties: { charset: 'UTF8', collation: 'en_US.utf8' }
}]

// ---------------------------------------------------------------------------
// Arquivos: Storage Account (Blob) para imagens de campanhas e comprovantes
// ---------------------------------------------------------------------------
resource storage 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: take('st${projeto}${sufixo}', 24)
  location: local
  tags: tags
  kind: 'StorageV2'
  sku: { name: 'Standard_LRS' }
  properties: {
    accessTier: 'Hot'
    minimumTlsVersion: 'TLS1_2'
    supportsHttpsTrafficOnly: true
    allowBlobPublicAccess: false
    allowSharedKeyAccess: false // acesso só por identidade gerenciada
  }
}

resource blobService 'Microsoft.Storage/storageAccounts/blobServices@2023-05-01' = {
  parent: storage
  name: 'default'
  properties: { deleteRetentionPolicy: { enabled: true, days: 7 } }
}

resource containerImagens 'Microsoft.Storage/storageAccounts/blobServices/containers@2023-05-01' = {
  parent: blobService
  name: 'imagens'
  properties: { publicAccess: 'None' }
}

resource containerComprovantes 'Microsoft.Storage/storageAccounts/blobServices/containers@2023-05-01' = {
  parent: blobService
  name: 'comprovantes'
  properties: { publicAccess: 'None' }
}

// ---------------------------------------------------------------------------
// Segredos: Key Vault (modelo de permissão RBAC)
// ---------------------------------------------------------------------------
resource kv 'Microsoft.KeyVault/vaults@2023-07-01' = {
  name: take('kv-${projeto}-${sufixo}', 24)
  location: local
  tags: tags
  properties: {
    tenantId: subscription().tenantId
    sku: { family: 'A', name: 'standard' }
    enableRbacAuthorization: true
    enableSoftDelete: true
    softDeleteRetentionInDays: 7
    publicNetworkAccess: 'Enabled'
  }
}

resource segredoJwt 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: kv
  name: 'JWT-SECRET'
  properties: { value: jwtSecret }
}

resource segredosBanco 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = [for a in ambientes: {
  parent: kv
  name: 'DATABASE-URL-${toUpper(a.nome)}'
  properties: {
    value: 'postgresql://${postgresAdminUser}:${uriComponent(postgresAdminPassword)}@${postgres.properties.fullyQualifiedDomainName}:5432/${a.banco}?sslmode=require&connection_limit=5'
  }
}]

// ---------------------------------------------------------------------------
// Frontend: Azure Static Web Apps (Free) — hospeda o build do PWA
// ---------------------------------------------------------------------------
resource swa 'Microsoft.Web/staticSites@2023-12-01' = {
  name: 'swa-${projeto}'
  location: localStaticWebApp
  tags: tags
  sku: { name: 'Free', tier: 'Free' }
  properties: {
    // o deploy é feito pelo GitHub Actions com o token de implantação
    provider: 'GitHub'
    stagingEnvironmentPolicy: 'Enabled'
    allowConfigFileUpdates: true
  }
}

// ---------------------------------------------------------------------------
// Backend: App Service Plan Linux B1 com duas web apps (staging e produção)
// ---------------------------------------------------------------------------
resource plano 'Microsoft.Web/serverfarms@2023-12-01' = {
  name: 'asp-${projeto}'
  location: local
  tags: tags
  kind: 'linux'
  sku: gratuito ? { name: 'F1', tier: 'Free', capacity: 1 } : { name: 'B1', tier: 'Basic', capacity: 1 }
  properties: { reserved: true }
}

resource apis 'Microsoft.Web/sites@2023-12-01' = [for (a, i) in ambientes: {
  name: '${projeto}-api-${a.nome}-${sufixo}'
  location: local
  tags: union(tags, { ambiente: a.nome })
  kind: 'app,linux'
  identity: { type: 'SystemAssigned' }
  properties: {
    serverFarmId: plano.id
    httpsOnly: true
    clientAffinityEnabled: false
    siteConfig: {
      linuxFxVersion: 'NODE|20-lts'
      // padrao: aplica as migrations do Prisma e sobe a API; gratuito: só sobe a API
      // (no F1 a CPU é limitada e o app "acorda" várias vezes; as migrations são aplicadas pelo Cloud Shell/CD)
      appCommandLine: gratuito ? 'node src/server.js' : 'npm run start:azure'
      alwaysOn: !gratuito // o plano F1 não permite Always On (a API "dorme" após ~20 min sem uso)
      http20Enabled: true
      minTlsVersion: '1.2'
      ftpsState: 'Disabled'
      healthCheckPath: gratuito ? null : '/api/health'
      cors: {
        allowedOrigins: concat([ 'https://${swa.properties.defaultHostname}' ], origensExtras)
      }
      appSettings: [
        { name: 'NODE_ENV', value: a.nodeEnv }
        { name: 'PORT', value: '8080' }
        { name: 'WEBSITES_PORT', value: '8080' }
        { name: 'SCM_DO_BUILD_DURING_DEPLOYMENT', value: 'false' } // o zip já vem com node_modules do CI
        { name: 'WEBSITE_RUN_FROM_PACKAGE', value: '1' } // roda direto do zip (sem extrair milhares de arquivos)
        { name: 'DATABASE_URL', value: '@Microsoft.KeyVault(VaultName=${kv.name};SecretName=DATABASE-URL-${toUpper(a.nome)})' }
        { name: 'JWT_SECRET', value: '@Microsoft.KeyVault(VaultName=${kv.name};SecretName=JWT-SECRET)' }
        { name: 'JWT_EXPIRES_IN', value: '8h' }
        { name: 'CORS_ORIGINS', value: join(concat([ 'https://${swa.properties.defaultHostname}' ], origensExtras), ',') }
        { name: 'APPLICATIONINSIGHTS_CONNECTION_STRING', value: appInsights.properties.ConnectionString }
        { name: 'AZURE_STORAGE_ACCOUNT', value: storage.name }
      ]
    }
  }
  dependsOn: [ segredoJwt, segredosBanco[i] ]
}]

// Logs da aplicação e HTTP enviados ao Log Analytics
resource diagnosticos 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = [for (a, i) in ambientes: {
  name: 'diag-${a.nome}'
  scope: apis[i]
  properties: {
    workspaceId: logs.id
    logs: [
      { category: 'AppServiceConsoleLogs', enabled: true }
      { category: 'AppServiceHTTPLogs', enabled: true }
    ]
    metrics: [ { category: 'AllMetrics', enabled: true } ]
  }
}]

// ---------------------------------------------------------------------------
// Permissões (RBAC) das identidades gerenciadas das APIs
// ---------------------------------------------------------------------------
var roleKvSecretsUser = '4633458b-17de-408a-b874-0445c86b69e6' // Key Vault Secrets User
var roleBlobContributor = 'ba92f5b4-2d11-453d-a403-e96b0029c9fe' // Storage Blob Data Contributor

resource kvAcesso 'Microsoft.Authorization/roleAssignments@2022-04-01' = [for (a, i) in ambientes: {
  name: guid(kv.id, apis[i].id, roleKvSecretsUser)
  scope: kv
  properties: {
    principalId: apis[i].identity.principalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', roleKvSecretsUser)
  }
}]

resource blobAcesso 'Microsoft.Authorization/roleAssignments@2022-04-01' = [for (a, i) in ambientes: {
  name: guid(storage.id, apis[i].id, roleBlobContributor)
  scope: storage
  properties: {
    principalId: apis[i].identity.principalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', roleBlobContributor)
  }
}]

// ---------------------------------------------------------------------------
// Alertas (Azure Monitor)
// ---------------------------------------------------------------------------
resource grupoAcao 'Microsoft.Insights/actionGroups@2023-01-01' = if (!gratuito) {
  name: 'ag-${projeto}'
  location: 'global'
  tags: tags
  properties: {
    groupShortName: 'doafacil'
    enabled: true
    emailReceivers: [ { name: 'responsavel', emailAddress: emailAlertas, useCommonAlertSchema: true } ]
  }
}

resource alerta5xx 'Microsoft.Insights/metricAlerts@2018-03-01' = if (!gratuito) {
  name: 'alerta-api-prod-erros-5xx'
  location: 'global'
  tags: tags
  properties: {
    description: 'Mais de 5 respostas 5xx em 5 minutos na API de produção'
    severity: 2
    enabled: true
    scopes: [ apis[1].id ]
    evaluationFrequency: 'PT1M'
    windowSize: 'PT5M'
    criteria: {
      'odata.type': 'Microsoft.Azure.Monitor.SingleResourceMultipleMetricCriteria'
      allOf: [ { name: 'http5xx', metricName: 'Http5xx', operator: 'GreaterThan', threshold: 5, timeAggregation: 'Total', criterionType: 'StaticThresholdCriterion' } ]
    }
    actions: [ { actionGroupId: grupoAcao.id } ]
  }
}

resource alertaSaude 'Microsoft.Insights/metricAlerts@2018-03-01' = if (!gratuito) {
  name: 'alerta-api-prod-health-check'
  location: 'global'
  tags: tags
  properties: {
    description: 'Health check (/api/health) da produção abaixo de 100%'
    severity: 1
    enabled: true
    scopes: [ apis[1].id ]
    evaluationFrequency: 'PT1M'
    windowSize: 'PT5M'
    criteria: {
      'odata.type': 'Microsoft.Azure.Monitor.SingleResourceMultipleMetricCriteria'
      allOf: [ { name: 'saude', metricName: 'HealthCheckStatus', operator: 'LessThan', threshold: 100, timeAggregation: 'Average', criterionType: 'StaticThresholdCriterion' } ]
    }
    actions: [ { actionGroupId: grupoAcao.id } ]
  }
}

resource alertaCpuBanco 'Microsoft.Insights/metricAlerts@2018-03-01' = if (!gratuito) {
  name: 'alerta-postgres-cpu'
  location: 'global'
  tags: tags
  properties: {
    description: 'CPU do PostgreSQL acima de 80% por 15 minutos'
    severity: 3
    enabled: true
    scopes: [ postgres.id ]
    evaluationFrequency: 'PT5M'
    windowSize: 'PT15M'
    criteria: {
      'odata.type': 'Microsoft.Azure.Monitor.SingleResourceMultipleMetricCriteria'
      allOf: [ { name: 'cpu', metricName: 'cpu_percent', operator: 'GreaterThan', threshold: 80, timeAggregation: 'Average', criterionType: 'StaticThresholdCriterion' } ]
    }
    actions: [ { actionGroupId: grupoAcao.id } ]
  }
}

// ---------------------------------------------------------------------------
// Saídas usadas para configurar os secrets do GitHub Actions
// ---------------------------------------------------------------------------
output apiStagingNome string = apis[0].name
output apiProdNome string = apis[1].name
output apiStagingUrl string = 'https://${apis[0].properties.defaultHostName}'
output apiProdUrl string = 'https://${apis[1].properties.defaultHostName}'
output frontendUrl string = 'https://${swa.properties.defaultHostname}'
output staticWebAppNome string = swa.name
output postgresHost string = postgres.properties.fullyQualifiedDomainName
output keyVaultNome string = kv.name
