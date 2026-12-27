// 保存済みデータに、初期値テンプレートで定義されているが保存時点では存在しなかった
// フィールド（後から追加された項目など）のデフォルト値を補って返す。
// これにより、読み込み直後のスナップショット（isDirty判定の基準）が
// 「キーが存在しない状態」ではなく「デフォルト値を持つ状態」になり、
// 一度トグルしたフィールドを元の値に戻した時に正しく未保存扱いが解除されるようになる。
export function deepMergeDefaults(defaults, loaded) {
  if (!loaded || typeof loaded !== 'object') return defaults;
  const result = { ...defaults };
  for (const key of Object.keys(loaded)) {
    const d = defaults[key];
    const l = loaded[key];
    const isPlainObject = (v) => v && typeof v === 'object' && !Array.isArray(v);
    result[key] = isPlainObject(d) && isPlainObject(l) ? deepMergeDefaults(d, l) : l;
  }
  return result;
}
