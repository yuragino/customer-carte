// 未保存の変更を検知し、画面遷移・タブを閉じる前に警告を出す
// getData() が返すオブジェクト（formData等）内のあらゆる変更（配列の追加削除やモーダル内の入力含む）を検知する。
// 読み込み直後の状態をスナップショットとして保持し、現在の内容と比較することで、
// 変更後に元の状態へ戻した場合は未保存扱いを解除する。
export function setupDirtyTracking(context, getData) {
  let baseline = null;
  Alpine.effect(() => {
    const snapshot = JSON.stringify(getData());
    if (baseline === null) { baseline = snapshot; return; }
    context.isDirty = snapshot !== baseline;
  });

  window.addEventListener('beforeunload', (event) => {
    if (!context.isDirty) return;
    event.preventDefault();
    event.returnValue = '';
  });
}
