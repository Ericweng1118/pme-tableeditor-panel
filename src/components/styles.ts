import { css } from '@emotion/css';
import { GrafanaTheme2 } from '@grafana/data';

export const getStyles = (theme: GrafanaTheme2) => {
  const cell = {
    padding: '3px 8px',
    borderBottom: `1px solid ${theme.colors.border.weak}`,
    borderRight: `1px solid ${theme.colors.border.weak}`,
    whiteSpace: 'nowrap' as const,
    height: 28,
  };
  const field = {
    font: 'inherit',
    color: theme.colors.text.primary,
    background: theme.colors.background.primary,
    border: `1px solid ${theme.colors.primary.border}`,
    borderRadius: 2,
    padding: '1px 4px',
    // 日期選擇器的圖示跟著深淺色主題
    colorScheme: theme.isDark ? 'dark' : 'light',
  };
  return {
    root: css({ display: 'flex', flexDirection: 'column', gap: theme.spacing(1), height: '100%' }),
    bar: css({ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: theme.spacing(1) }),
    spacer: css({ flex: 1 }),
    muted: css({ color: theme.colors.text.secondary, fontSize: theme.typography.bodySmall.fontSize }),
    scroll: css({ flex: 1, minHeight: 0, overflow: 'auto' }),
    table: css({
      borderCollapse: 'separate',
      borderSpacing: 0,
      fontSize: theme.typography.bodySmall.fontSize,
      fontVariantNumeric: 'tabular-nums',
      th: {
        ...cell,
        position: 'sticky',
        top: 0,
        zIndex: 1,
        textAlign: 'left',
        fontWeight: theme.typography.fontWeightMedium,
        background: theme.colors.background.secondary,
      },
      td: cell,
    }),
    header: css({ display: 'inline-flex', alignItems: 'center', gap: 4 }),
    headerButton: css({
      display: 'inline-flex',
      alignItems: 'center',
      gap: 2,
      padding: 0,
      border: 'none',
      background: 'none',
      font: 'inherit',
      color: 'inherit',
      cursor: 'pointer',
      '&:hover': { color: theme.colors.text.maxContrast },
      '&:focus-visible': { outline: `2px solid ${theme.colors.primary.border}` },
    }),
    filterOff: css({ color: theme.colors.text.disabled }),
    filterOn: css({ color: theme.colors.primary.text }),
    filter: css({ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: theme.spacing(1) }),
    key: css({ color: theme.colors.text.secondary }),
    editable: css({
      cursor: 'text',
      '&:hover': { background: theme.colors.action.hover },
      '&:focus-visible': { outline: `2px solid ${theme.colors.primary.border}`, outlineOffset: -2 },
    }),
    num: css({ textAlign: 'right' }),
    changed: css({ background: theme.colors.warning.transparent }),
    newRow: css({ td: { background: theme.colors.success.transparent } }),
    text: css({
      display: 'inline-block',
      maxWidth: 320,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      verticalAlign: 'bottom',
    }),
    placeholder: css({ color: theme.colors.text.disabled }),
    input: css({ ...field, width: '100%', minWidth: 90, textAlign: 'inherit' }),
    textarea: css({ ...field, width: 360, height: 160, fontFamily: theme.typography.fontFamilyMonospace }),
    wide: css({ width: 'min(1000px, 95vw)' }),
    history: css({ maxHeight: '60vh', overflow: 'auto', marginBottom: theme.spacing(1) }),
    wrap: css({ '&&': { whiteSpace: 'normal' }, wordBreak: 'break-all', del: { color: theme.colors.text.secondary } }),
    diff: css({
      maxHeight: '50vh',
      overflow: 'auto',
      h6: { margin: theme.spacing(1, 0, 0.5) },
      li: { listStyle: 'none', wordBreak: 'break-all' },
      del: { color: theme.colors.text.secondary },
    }),
  };
};
export type Styles = ReturnType<typeof getStyles>;
