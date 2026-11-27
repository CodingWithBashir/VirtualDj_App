import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './styles/tokens.css'
import { useSettingsStore } from './stores/settings'
import { useLibraryStore } from './stores/library'
import { useEngineStore } from './stores/engine'

const app = createApp(App)
app.use(createPinia())
app.use(router)
const settings = useSettingsStore()
const library = useLibraryStore()
const engine = useEngineStore()
await settings.load()
await library.load()
engine.init()
app.mount('#app')
