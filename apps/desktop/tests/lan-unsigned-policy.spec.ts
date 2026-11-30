import { expect, it } from 'vitest'
import { createElectronBuilderConfig } from '../scripts/electron-builder-config.mjs'

it('keeps the private unsigned test installer free of login policy without weakening signed or public packages', () => {
  const environment = { DSH_DESKTOP_APP_ID: 'cn.decrypthub.desktop.preview', DSH_DESKTOP_AUTO_UPDATE_ENV: 'test',
    DSH_DESKTOP_UPDATE_ORIGIN: 'http://192.168.200.195:18081', DSH_DESKTOP_UNSIGNED: '1' }
  const config = createElectronBuilderConfig(environment, 'win32', 'x64')
  expect(config.extraMetadata).not.toHaveProperty('dshMandatoryUpdatePolicy')
  expect(config.artifactName).toContain('-unsigned')
  expect(config).toHaveProperty('productName', 'DecryptHub')
  expect(() => createElectronBuilderConfig({ ...environment, DSH_DESKTOP_UNSIGNED: '0' }, 'win32', 'x64')).toThrow()
  expect(() => createElectronBuilderConfig({ ...environment, DSH_DESKTOP_AUTO_UPDATE_ENV: 'production' }, 'win32', 'x64')).toThrow()
  expect(() => createElectronBuilderConfig({ ...environment, DSH_DESKTOP_UPDATE_ORIGIN: 'https://public.example.com' }, 'win32', 'x64')).toThrow()
})
