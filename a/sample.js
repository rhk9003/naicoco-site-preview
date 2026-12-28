/* 戴帽子的範本用的播放器（只有預覽版會載入）。
   正式的影片放 YouTube；範本的短片直接放在 a/ 裡，由這支照 YouTube 播放器的介面播，網站自己的程式（site.js）不用為範本改。 */
const SAMPLE_DIR = new URL('.', document.currentScript.src);   // 影片跟這支程式放在一起，哪一頁載入都找得到
window.YT = {Player: class {
  constructor(slot, o) {
    const v = this.v = document.createElement('video'), tell = (n, d) => { if (!this.gone && o.events[n]) o.events[n]({target: this, data: d}); };
    v.src = new URL(o.videoId + '.mp4', SAMPLE_DIR); v.muted = v.playsInline = true; v.preload = 'auto'; v.style.objectFit = 'cover';
    v.onplaying = () => tell('onStateChange', 1); v.onwaiting = () => tell('onStateChange', 3);
    v.onpause = () => { if (!v.ended) tell('onStateChange', 2); }; v.onended = () => tell('onStateChange', 0); v.onerror = () => tell('onError', 5);
    v.onclick = () => { if (v.paused) this.playVideo(); else v.pause(); };
    slot.replaceWith(v); setTimeout(() => tell('onReady'));
  }
  playVideo() { this.v.play().catch(() => {}); }
  pauseVideo() { this.v.pause(); }
  mute() {}
  unMute() {}   // 範本的短片沒有聲音
  seekTo(s) { this.v.currentTime = s; }
  getDuration() { return this.v.duration || 0; }
  getCurrentTime() { return this.v.currentTime; }
  getPlayerState() { const v = this.v; return v.ended ? 0 : v.paused ? 2 : v.readyState < 3 ? 3 : 1; }
  getIframe() { return this.v; }
  destroy() { this.gone = true; this.v.pause(); this.v.remove(); }
}};
