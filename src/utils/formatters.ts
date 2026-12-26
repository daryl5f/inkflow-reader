import { AppLanguage } from '../types/book';

export function formatWordCount(words: number, lang: AppLanguage = 'zh'): string {
  if (lang === 'en') {
    if (words >= 1000) {
      return `${(words / 1000).toFixed(1)}k words`;
    }
    return `${words.toLocaleString()} words`;
  }
  if (words >= 10000) {
    return `${(words / 10000).toFixed(1)} 万字`;
  }
  return `${words.toLocaleString()} 字`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatRelativeTime(timestamp: number, lang: AppLanguage = 'zh'): string {
  const diffMs = Date.now() - timestamp;
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return lang === 'en' ? 'Just now' : '刚刚';
  if (mins < 60) return lang === 'en' ? `${mins}m ago` : `${mins} 分钟前`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return lang === 'en' ? `${hours}h ago` : `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return lang === 'en' ? `${days}d ago` : `${days} 天前`;
  const d = new Date(timestamp);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}
