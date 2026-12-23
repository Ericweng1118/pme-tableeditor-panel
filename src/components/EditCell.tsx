// 可編輯儲存格：平常顯示文字，取得焦點（點擊 / Tab）才換成輸入框，資料多時不會產生上千個輸入框
import React, { useRef, useState } from 'react';
import { cx } from '@emotion/css';
import { Styles } from './styles';

interface Props {
  text: string;
  label: string;
  type: string;
  multiline: boolean;
  changed: boolean;
  numeric: boolean;
  placeholder?: string;
  styles: Styles;
  onCommit: (text: string) => void;
}

export function EditCell({ text, label, type, multiline, changed, numeric, placeholder, styles, onCommit }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const cancelled = useRef(false);
  const editing = draft !== null;

  const finish = () => {
    if (!cancelled.current && draft !== null && draft !== text) {
      onCommit(draft);
    }
    cancelled.current = false;
    setDraft(null);
  };
  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    e.stopPropagation(); // 避免觸發 Grafana 的快捷鍵
    if (e.nativeEvent.isComposing) {
      return; // 中文輸入法選字中的 Enter / Esc 不處理
    }
    if (e.key === 'Escape') {
      cancelled.current = true;
      e.currentTarget.blur();
    } else if (e.key === 'Enter' && !multiline) {
      e.currentTarget.blur();
    }
  };
  const common = {
    autoFocus: true,
    'aria-label': label,
    value: draft ?? '',
    onBlur: finish,
    onKeyDown,
  };

  return (
    <td
      className={cx(styles.editable, numeric && styles.num, changed && styles.changed)}
      // 編輯中不可再取得焦點，否則 Shift+Tab 會停在同一格
      tabIndex={editing ? -1 : 0}
      aria-label={editing ? undefined : `${label}：${text || '空白'}`}
      onFocus={(e) => {
        if (e.target === e.currentTarget && !editing) {
          setDraft(text);
        }
      }}
    >
      {!editing ? (
        <span className={text ? styles.text : styles.placeholder}>{text || placeholder}</span>
      ) : multiline ? (
        <textarea {...common} className={styles.textarea} onChange={(e) => setDraft(e.target.value)} />
      ) : (
        <input {...common} type={type} className={styles.input} onChange={(e) => setDraft(e.target.value)} />
      )}
    </td>
  );
}
