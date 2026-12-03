// Element Plus 样式必须先于设计令牌与映射引入，后两者依赖这一顺序覆盖 `--el-*`。
import 'element-plus/dist/index.css'
import './styles/design-system/tokens.css'
import './styles/design-system/fonts/fonts.css'
import './styles/design-system/element-plus.css'
import './styles/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import { VueQueryPlugin } from '@tanstack/vue-query'

import App from './App.vue'
import router from './app/router'
import { queryClient, registerQueryCacheReset } from './app/query'

registerQueryCacheReset()

const app = createApp(App)

app.use(createPinia())
app.use(ElementPlus)
app.use(VueQueryPlugin, { queryClient })
app.use(router)

app.mount('#app')
