import { Component, type ReactNode } from 'react'
import { t } from '@/i18n'

/** Evita una pantalla en blanco si falla la vista 3D. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }
  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true }
  }
  override render(): ReactNode {
    if (!this.state.failed) return this.props.children
    return (
      <main role="alert" className="fixed inset-0 z-70 grid place-items-center bg-void p-6 text-center">
        <div>
          <h1 className="font-display text-2xl">{t('crash')}</h1>
          <button type="button" className="chip chip-primary mt-5" onClick={() => location.reload()}>{t('reload')}</button>
          <a className="chip mt-5 ml-2" href="?info">{t('infoOpen')}</a>
        </div>
      </main>
    )
  }
}
