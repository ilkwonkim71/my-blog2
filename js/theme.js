// 다크 모드 토글
// 첫 테마 적용은 각 HTML <head>의 인라인 스크립트가 맡는다(깜빡임 방지).
// 이 모듈은 토글 버튼 동작, 선택 저장, 시스템 설정 변화 반영을 맡는다.

const STORAGE_KEY = 'theme';
const root = document.documentElement;
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

function getStored() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

function setStored(theme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // 저장소를 쓸 수 없는 환경(사생활 보호 모드 등)에서는 이번 방문에만 적용한다
  }
}

function currentTheme() {
  return root.dataset.theme === 'dark' ? 'dark' : 'light';
}

function updateButtons() {
  const isDark = currentTheme() === 'dark';
  document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
    button.setAttribute('aria-pressed', String(isDark));
    button.title = isDark ? '라이트 모드로 전환' : '다크 모드로 전환';
  });
}

function applyTheme(theme) {
  root.dataset.theme = theme;
  updateButtons();
}

export function initTheme() {
  updateButtons();

  document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
    button.addEventListener('click', () => {
      const next = currentTheme() === 'dark' ? 'light' : 'dark';
      setStored(next);
      applyTheme(next);
    });
  });

  // 사용자가 직접 고른 적이 없으면 시스템 설정 변화를 따라간다
  darkQuery.addEventListener('change', (event) => {
    if (!getStored()) applyTheme(event.matches ? 'dark' : 'light');
  });
}
