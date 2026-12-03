<script setup lang="ts">
import jimuMark from '../assets/jimu-mark.svg'

interface AuthLayoutProps {
  panelTitle: string
  panelDescription: string
}

defineProps<AuthLayoutProps>()
</script>

<template>
  <div class="auth-shell">
    <aside class="auth-context" aria-label="Jimu Hub 产品说明">
      <div class="brand-lockup">
        <img :src="jimuMark" class="brand-mark" alt="" aria-hidden="true" />
        <span class="brand-name">Jimu Hub</span>
      </div>

      <ul class="auth-facts">
        <li>
          <strong>统一身份</strong>
          <span>同一个账号进入管理与业务工作区。</span>
        </li>
        <li>
          <strong>角色授权</strong>
          <span>权限按角色授予，界面按能力呈现。</span>
        </li>
        <li>
          <strong>租户边界</strong>
          <span>归属与判定以服务端返回为准。</span>
        </li>
      </ul>
    </aside>

    <main class="auth-panel" aria-labelledby="auth-panel-title">
      <div class="auth-content">
        <h1 id="auth-panel-title" class="auth-panel-title">{{ panelTitle }}</h1>
        <p class="auth-panel-description">{{ panelDescription }}</p>

        <slot />
      </div>
    </main>
  </div>
</template>

<style scoped>
.auth-shell {
  display: grid;
  grid-template-columns: 360px minmax(0, 1fr);
  min-height: 100vh;
  background: var(--ds-bg);
  color: var(--ds-fg);
}

.auth-context {
  display: flex;
  flex-direction: column;
  gap: 56px;
  padding: 40px;
  color: var(--ds-bg);
  background: var(--ds-fg);
  border-right: 1px solid color-mix(in srgb, var(--ds-bg) 12%, transparent);
}

.brand-lockup {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.brand-mark {
  display: block;
  width: 28px;
  height: 28px;
}

.brand-name {
  font-size: var(--ds-text-ui);
  font-weight: var(--ds-w-strong);
  letter-spacing: -0.01em;
  line-height: 1;
}

.auth-facts {
  display: grid;
  gap: var(--ds-space-5);
  margin: 0;
  padding: 0;
  list-style: none;
}

.auth-facts li {
  display: grid;
  gap: 6px;
}

.auth-facts strong {
  font-size: var(--ds-text-ui);
  font-weight: var(--ds-w-medium);
}

.auth-facts span {
  color: var(--ds-surface);
  font-size: var(--ds-text-xs);
  line-height: var(--ds-lh-body);
}

.auth-panel {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--ds-space-7);
  background: var(--ds-bg);
}

.auth-content {
  width: min(100%, 380px);
}

.auth-panel-title {
  margin: 0;
  color: var(--ds-fg);
  /* 认证页标题固定 24px，不随视口放大 */
  font-size: 1.5rem;
  font-weight: var(--ds-w-medium);
  line-height: var(--ds-lh-title);
}

.auth-panel-description {
  margin: var(--ds-space-2) 0 0;
  color: var(--ds-muted);
  font-size: var(--ds-text-ui);
  line-height: var(--ds-lh-ui);
}

.auth-content :deep(.auth-alert-stack) {
  display: grid;
  gap: var(--ds-space-3);
  margin-top: var(--ds-space-5);
}

.auth-content :deep(.auth-form) {
  margin-top: var(--ds-space-6);
}

.auth-content :deep(.auth-form .el-form-item) {
  margin-bottom: 20px;
}

.auth-content :deep(.auth-form .el-form-item__label) {
  height: auto;
  margin-bottom: var(--ds-space-2);
  color: var(--ds-fg);
  font-size: var(--ds-text-ui);
  font-weight: var(--ds-w-medium);
  line-height: var(--ds-lh-ui);
}

.auth-content :deep(.auth-form .el-input__wrapper) {
  min-height: 40px;
  outline: 2px solid transparent;
  outline-offset: 1px;
  box-shadow: 0 0 0 1px var(--ds-line) inset;
}

.auth-content :deep(.auth-form .el-input__wrapper.is-focus) {
  outline-color: var(--ds-accent);
  box-shadow: 0 0 0 1px var(--ds-accent) inset;
}

.auth-content :deep(.auth-field-help) {
  display: block;
  margin-top: var(--ds-space-1);
  color: var(--ds-muted);
  font-size: var(--ds-text-xs);
  line-height: 1.5;
}

.auth-content :deep(.auth-options) {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--ds-space-3) var(--ds-space-4);
  margin-bottom: var(--ds-space-5);
}

.auth-content :deep(.auth-options .el-checkbox) {
  min-height: 40px;
}

.auth-content :deep(.auth-link) {
  color: var(--ds-accent);
  font-size: var(--ds-text-ui);
}

.auth-content :deep(.auth-link:focus-visible) {
  outline: 2px solid var(--ds-accent);
  outline-offset: 2px;
}

.auth-content :deep(.auth-captcha-row) {
  display: flex;
  align-items: center;
  gap: var(--ds-space-3);
  width: 100%;
}

.auth-content :deep(.auth-captcha-row .el-input) {
  min-width: 0;
  flex: 1;
}

.auth-content :deep(.auth-captcha-image) {
  flex: 0 0 120px;
  width: 120px;
  height: 40px;
  border: 1px solid var(--ds-line);
  border-radius: var(--ds-radius);
  object-fit: contain;
}

.auth-content :deep(.auth-submit) {
  width: 100%;
  min-height: 40px;
}

@media (hover: hover) {
  .auth-content :deep(.auth-form .el-input__wrapper:hover:not(.is-focus)) {
    box-shadow: 0 0 0 1px var(--ds-muted) inset;
  }
}

.auth-context,
.auth-panel {
  animation: auth-reveal var(--ds-dur-base) var(--ds-ease-out) both;
}

.auth-panel {
  animation-delay: 40ms;
}

@keyframes auth-reveal {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

@media (max-width: 1023px) {
  .auth-shell {
    grid-template-columns: 320px minmax(0, 1fr);
  }

  .auth-context {
    padding: var(--ds-space-6);
  }

  .auth-panel {
    padding: var(--ds-space-6);
  }
}

@media (max-width: 899px) {
  .auth-shell {
    min-height: 100dvh;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
  }

  .auth-context {
    flex-direction: row;
    align-items: center;
    align-self: start;
    gap: 0;
    min-height: 72px;
    padding: 0 var(--ds-space-5);
    border-right: 0;
    border-bottom: 1px solid color-mix(in srgb, var(--ds-bg) 12%, transparent);
  }

  .auth-facts {
    display: none;
  }

  .auth-panel {
    align-items: flex-start;
    padding: var(--ds-space-6) var(--ds-space-5) var(--ds-space-7);
  }
}

@media (max-width: 640px) {
  .auth-content :deep(.auth-form .el-input__wrapper),
  .auth-content :deep(.auth-options .el-checkbox),
  .auth-content :deep(.auth-submit) {
    min-height: 44px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .auth-context,
  .auth-panel {
    animation: none;
  }
}
</style>
