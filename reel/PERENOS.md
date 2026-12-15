# Перенос проекта рилсов в другой (локальный) проект

Весь код лежит в архиве `export/reels_code.zip`. Его же можно взять целиком из репозитория:
ветка `claude/video-reels-rules-check-x0jquu`, папка `reel/`.

Платных сервисов в создании видео нет. Всё сделано кодом и бесплатными моделями.
vidIQ использовался только для загрузки готового видео в Instagram.

## 1. Стиль «4 · Cinematic Night»

Отдельного HTML-образца нет: стиль встроен в `src/main.js` каждого ролика
(лучше всего брать `r4/src/main.js`). HTML-страница только подключает собранный скрипт:

```html
<!DOCTYPE html><html><head><meta charset="utf-8"></head><body><script src="app.js"></script></body></html>
```

Что задаёт стиль (`r4/src/main.js`):
- рендерер `WebGLRenderer`, размер 1080×1920, `pixelRatio` 1, тени `PCFSoftShadowMap`;
- тон-маппинг `ACESFilmicToneMapping`, экспозиция от 1.0 до 1.3 (своя для каждой сцены, таблица `ENV`);
- туман `FogExp2`, цвет и плотность тоже задаются в `ENV`;
- постобработка `EffectComposer`:
  1. `RenderPass` в буфер HalfFloat с MSAA 4;
  2. `UnrealBloomPass` (сила 0.55, радиус 0.5, порог 0.85);
  3. `OutputPass`;
  4. свой `ShaderPass` с виньеткой, зерном, хроматической аберрацией, обесцвечиванием, цветовым тоном (`uTint`), затемнением, вспышкой и глитчем;
- тёплый свет «у камеры» (`PointLight #ffd8b8`), чтобы лица не были тёмными;
- остальной свет (луна, фонари, окна, полусфера) создаётся в файлах миров.

## 2. Персонажи

Файл `src/avatar.js`:
- `makeAvatar(o)` собирает блочного персонажа: скруглённые детали (`RoundedBoxGeometry`) и лицо, нарисованное на canvas;
- `PATRYK` задаёт набор деталей Патрика: гогглы, веснушки, полоски на рукавах, нашивка-молния, перчатки. Цвета по умолчанию: рыжие волосы, красный бомбер, серые карго, белые кроссовки с красной подошвой;
- `MOM` — мама;
- `pose(A, p)` ставит позу (руки, ноги, голова, наклон);
- `walkPose(t, speed, amp)` даёт ходьбу и бег (бег = большая скорость и амплитуда);
- эмоции: `A.setFace('...')` меняет нарисованное лицо. Есть варианты neutral, smile, grin, laugh, sad, worried, scared, terror, shout, shh, blank.

Другие персонажи:
- `r2/src/world2.js`: старик `makeOld()`, подруга `FRIEND`, подсветка со спины `addBackKey()`;
- `r3/src/world3.js`: облако над головой `addCloud()`.

## 3. Миры

| Файл | Что внутри |
|---|---|
| `src/world.js` | ролик 1: зал, кухня, улица, текст из тумана |
| `r2/src/world2.js` | ролик 2: площадь города, спальня, башня изнутри |
| `r3/src/world3.js` | ролик 3: город с облаками, гроза, радуга |
| `r4/src/world4.js` | ролик 4: фонарики с надписями, лес упавших фонариков, шар из фонариков, космос |

Раскадровка с камерами и движением задана в `rN/src/shots.js`, по кадру на каждую фразу.

## 4. Субтитры

Файл `tools/subs.py`, формат ASS. В видео они впекаются через ffmpeg.
- одно слово за раз, ЗАГЛАВНЫМИ;
- шрифт Inter Display Black, размер 92;
- белый текст, чёрная обводка 7, тень 3;
- по центру по горизонтали, по вертикали на y = 1430 из 1920 (нижняя треть, выше кнопок Instagram);
- появление: слово растёт с 70% до 100% и поднимается на 12 px за 90 мс;
- тайминг слов берётся из `build/timing.json` (распознавание речи faster-whisper);
- «PATRICK» в субтитрах заменяется на «PATRYK».

Водяной знак `@the.blocky.narrator` ставится в `tools/finalize.sh`:
вверху по центру, y = 250, Inter Display Bold 46, белый с прозрачностью 72%.

## 5. Рендер в видео

1. Сборка: `npx esbuild rN/src/main.js --bundle --outfile=rN/build/app.js`.
2. Кадры: `node rN/render.cjs <папка> 30 <номер_потока> 4`.
   - Playwright открывает страницу в Chromium (WebGL через SwiftShader);
   - для каждого кадра вызывается `window.renderAt(t)`;
   - кадр сохраняется в JPEG с качеством 0.92;
   - 4 потока, 30 кадров в секунду, 1080×1920.
3. Сборка видео: `tools/finalize.sh <кадры> <mix.wav> <subs.ass> <out.mp4>`.
   - видео H.264 (libx264), 2 прохода, битрейт 5 Мбит/с, preset medium, yuv420p;
   - звук AAC 192 кбит/с, 44.1 кГц;
   - громкость через loudnorm в 2 прохода, цель −14 LUFS (на выходе около −15).

Звук делается так:
- голоса: `tools/voice.py` и `rN/voiceN.py`, Chatterbox TTS, голоса клонируются с образцов в `voices/*.wav`, настройки в `voices/cast.json`;
- проверка озвучки: `tools/ears.py` (whisper, эмоции, высота голоса);
- микс: `rN/mixN.py`, `tools/mix.py`. Звуки из библиотеки `sfx/` (CC0, BigSoundBank и OpenGameArt) плюс синтезированные пэды. Сама библиотека (107 МБ) в архив не входит: она есть в репозитории, папка `reel/sfx`;
- в роликах 1–4 нет музыкального трека. Со следующего ролика добавляется бесплатная музыка без авторских прав.

## 6. Версии

JavaScript (npm, ставится через `npm install` из `package.json`):
- three 0.170.0 (npm, не CDN), плюс модули из `three/examples/jsm`: EffectComposer, RenderPass, UnrealBloomPass, OutputPass, ShaderPass, RoundedBoxGeometry;
- esbuild 0.28.2;
- playwright: та версия, что стоит в системе (Chromium);
- Node 22.

Python (голос и проверка):
- chatterbox-tts 0.1.7, torch 2.6.0, torchaudio 2.6.0;
- faster-whisper 1.2.1, librosa 0.11, soundfile 0.14, numpy;
- kokoro-onnx 0.6.1 (голос Kokoro был нужен только для образца голоса Патрика);
- для `ears.py`: funasr 1.4.29 (распознавание эмоций).

Программы: ffmpeg 6.1, шрифт Inter (Inter Display).
