import {Config} from '@remotion/cli/config';

// 一般電腦不用設定，Remotion 會自己下載瀏覽器。
// 沒有顯示卡的雲端環境：設定 REMOTION_CHROME 指向現成的 headless Chrome，並用軟體算圖。
if (process.env.REMOTION_CHROME) {
  Config.setBrowserExecutable(process.env.REMOTION_CHROME);
  Config.setChromiumOpenGlRenderer('swiftshader');
}
