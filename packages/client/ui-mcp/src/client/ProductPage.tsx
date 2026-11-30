/** Independent DecryptHub product extension and read-only information view. */
import { useEffect, useState } from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import type { HostObservable, InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import { ComponentsPage } from './ComponentsPage.tsx'
import type { ComponentsPageInjected } from './ComponentsPage.tsx'
import type { InformationState } from './information-source.ts'
import css from './Page.module.css'

/** Component management remains separate from the viewer's read-only capabilities. */
export interface ProductPageInjected extends ComponentsPageInjected {
  hooks: ComponentsPageInjected['hooks'] & { information: HostObservable<InformationState> }
  loadInformation: () => Promise<void>
}
type ProductFace = PropsLocale<'settings.mcp'> & InjectFace<ProductPageInjected>
interface InformationInjected {
  hooks: { information: HostObservable<InformationState> }
  loadInformation: () => Promise<void>
}
type InformationFace = PropsLocale<'settings.mcp'> & InjectFace<InformationInjected>

/** The information renderer receives read capabilities only, not component management. */
function InformationPage(props: InformationFace) {
  const state = props.useInformation(value => value)
  useEffect(() => { void props.loadInformation() }, [props.loadInformation])
  return <section aria-label={props.t('information.title')} data-testid="product-information">
    <p className={css.intro}>{props.t('information.scope')}</p>
    <Button size="sm" variant="ghost" disabled={state.loading} onClick={() => { void props.loadInformation() }}>{props.t('information.refresh')}</Button>
    {state.loading ? <p role="status">{props.t('loading')}</p> : <>
      <h2 className={css.sectionLabel}>{props.t('information.instructions')}</h2>
      {state.instructionsFailed ? <p role="alert" className={css.error}>{props.t('information.instructionsFailed')}</p>
        : state.instructions.length === 0 ? <p>{props.t('information.empty')}</p>
          : state.instructions.map(entry => <article key={entry.name} className={css.informationEntry}>
            <h3>{entry.name}</h3>
            <p>{props.t('information.source', { source: entry.source })}</p>
            <p>{props.t('information.state', { state: props.t(entry.state === 'active' ? 'information.globalActive' : `information.state.${entry.state}`) })}</p>
            <pre className={css.informationBody}>{entry.body || props.t('information.noBody')}</pre>
          </article>)}
      <h2 className={css.sectionLabel}>{props.t('information.plugins')}</h2>
      {state.pluginsFailed ? <p role="alert" className={css.error}>{props.t('information.pluginsFailed')}</p>
        : state.plugins.length === 0 ? <p>{props.t('information.empty')}</p>
          : state.plugins.map(entry => <article key={entry.source} className={css.informationEntry}>
            <h3>{entry.name}</h3>
            <p>{props.t('information.source', { source: entry.source })}</p>
            <p>{props.t('information.state', { state: props.t(`information.state.${entry.state}`) })}</p>
            <pre className={css.informationBody}>{entry.body}</pre>
          </article>)}
    </>}
  </section>
}

/** Render the independent product extension panel.
 * @param props - product observations and explicit management capabilities.
 * @returns product chrome and the selected in-place view.
 */
export function ProductPage(props: ProductFace) {
  const [information, setInformation] = useState(false)
  return <div className={css.combined} data-testid="decrypthub-product-page">
    <p className={css.intro}>{props.t('extension.group')}</p>
    <div className={css.pageHeading}>
      <h1>{props.t(information ? 'information.title' : 'extension.title')}</h1>
      <Button size="sm" variant="ghost" onClick={() => { setInformation(value => !value) }}>
        {props.t(information ? 'information.back' : 'information.title')}
      </Button>
    </div>
    {information ? <InformationPage t={props.t} useInformation={props.useInformation} loadInformation={props.loadInformation} />
      : <ComponentsPage t={props.t} useComponents={props.useComponents} useMcp={props.useMcp} source={props.source} mcp={props.mcp} />}
  </div>
}

/** Render product management as a scrollable main panel.
 * @param props - main-panel runtime and product capabilities.
 * @returns the independently reachable product page.
 */
export function ProductMainPage(props: PropsRuntime<'main'> & ProductFace) {
  return <div className={css.main}><ProductPage {...props} /></div>
}
