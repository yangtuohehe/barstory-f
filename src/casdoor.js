// src/casdoor.js
import Sdk from 'casdoor-js-sdk'

const defaultConfig = {
  serverUrl: 'http://localhost:8000',
  clientId: 'f449d4bc2bf2192228af',
  organizationName: 'BarStory_user',
  appName: 'barstory-backend',
  redirectPath: '/callback',
}

export let casdoorServerUrl = defaultConfig.serverUrl

export const casdoorSdkReady = fetch('/config.json')
  .then(res => res.json())
  .then(config => {
    casdoorServerUrl = config.casdoorServerUrl || defaultConfig.serverUrl
    return new Sdk({
      serverUrl: casdoorServerUrl,
      clientId: config.clientId,
      organizationName: config.organizationName,
      appName: config.appName,
      redirectPath: config.redirectPath,
    })
  })
  .catch(err => {
    console.error('加载 config.json 失败，使用默认配置', err)
    return new Sdk(defaultConfig)
  })