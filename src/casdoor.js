// src/casdoor.js
import Sdk from 'casdoor-js-sdk'

// 默认配置（与 public/config.json 保持一致，作为兜底）
const defaultConfig = {
  serverUrl: 'http://localhost:8000',
  clientId: 'f449d4bc2bf2192228af',
  organizationName: 'BarStory_user',
  appName: 'barstory-backend',
  redirectPath: '/callback',
}

// 🌟 异步加载运行时配置，加载完成后创建 SDK 实例
export const casdoorSdkReady = fetch('/config.json')
  .then(res => res.json())
  .then(config => {
    const sdk = new Sdk({
      serverUrl: config.casdoorServerUrl,
      clientId: config.clientId,
      organizationName: config.organizationName,
      appName: config.appName,
      redirectPath: config.redirectPath,
    })
    return sdk
  })
  .catch(err => {
    console.error('加载 config.json 失败，使用默认配置', err)
    return new Sdk(defaultConfig)
  })

// 同步导出一个默认实例（兜底，配置加载完前的旧实例）
export const casdoorSdk = new Sdk(defaultConfig)

// 配置加载完成后自动替换默认实例
casdoorSdkReady.then(sdk => {
  Object.assign(casdoorSdk, sdk)
})