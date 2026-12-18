function select(name, label, options = {}) {
  const items = Object.entries(options).map(([value, text]) =>
    `<option value="${value}">${text}</option>`).join('');
  return `<label>${label}<select name="${name}">${items}</select></label>`;
}

function range(name, label, min, max, step = 1) {
  return `<label>${label}<input name="${name}" type="range" min="${min}" max="${max}" step="${step}"><output></output></label>`;
}

function color(name, label) {
  return `<div class="color"><label>${label}<input name="${name}" type="color"></label>
    <input type="text" data-hex="${name}" maxlength="9" aria-label="${label} HEX" spellcheck="false"></div>`;
}

export const settings = `
<div id="prefs" hidden>
  <nav aria-label="外观设置">
    <button data-page="lyricsPage" aria-pressed="false">歌词</button>
    <button data-page="playerPage" aria-pressed="true">播放器</button>
    <button data-page="imagesPage" aria-pressed="false">背景</button>
    <button data-page="assetsPage" aria-pressed="false">资源</button>
  </nav>
  <div id="fields">
    <div id="lyricsPage" hidden>
      ${select('primaryFont','主歌词字体')}
      <div class="preview" id="primarySample">星光 · かな · ABC</div>
      ${color('primaryColor','主歌词颜色')}
      ${range('primarySize','主歌词字号',.02,.14,.001)}
      ${select('secondaryFont','第二语言字体')}
      <div class="preview" id="secondarySample">星光 · かな · ABC</div>
      ${color('secondaryColor','第二语言颜色')}
      ${range('secondarySize','第二语言字号',.02,.14,.001)}
      ${range('gap','双语间距',0,.2,.001)}
      ${select('side','歌词位置',{alternate:'左右交替',left:'固定左侧',right:'固定右侧'})}
      ${range('leftMargin','左边距',.02,.3,.005)}
      ${range('rightMargin','右边距',.02,.3,.005)}
      ${range('y','纵向位置',.08,.92,.005)}
      ${range('maxWidth','最大宽度',.1,.45,.005)}
      ${range('tiltX','俯仰角 °',-45,45,.1)}
      ${range('tiltY','左右倾斜 °',-45,45,.1)}
      ${range('roll','旋转 °',-45,45,.1)}
      ${range('depth','纵深',0,.4,.01)}
      ${range('perspective','透视',0,1.5,.05)}
      ${range('float','浮动幅度',0,.05,.001)}
      ${select('effect','消失效果',{dissolve:'消散',fade:'淡出'})}
      ${select('dissolveMode','消散方式',{character:'字符',line:'行',pixel:'像素'})}
      ${select('dissolveDirection','消散方向',{'left-to-right':'从左到右','right-to-left':'从右到左','center-out':'中心向外',random:'随机'})}
      ${range('dissolveGroupSize','分组大小',1,10)}
      ${range('fadeOut','消散时长 (秒)',0,3,.05)}
    </div>
    <div id="playerPage">
      ${select('theme','主题',{dark:'深色玻璃',light:'浅色玻璃',outline:'透明线框',minimal:'极简透明'})}
      ${select('font','界面字体')}
      ${range('size','界面字号',12,18)}
      ${range('scale','缩放 (%)',80,130)}
      ${select('position','停靠位置',{br:'右下',bl:'左下',tr:'右上',tl:'左上'})}
      ${range('gapX','水平边距',0,80)}
      ${range('gapY','垂直边距',0,80)}
      ${range('opacity','玻璃底色 (%)',0,100)}
      ${color('textColor','文字颜色')}
      ${color('controlColor','按钮颜色')}
      ${color('borderColor','边框颜色')}
      ${color('accent','强调色')}
      <label>悬停展开<input type="checkbox" name="expandOnHover"></label>
      ${range('autoFold','自动折叠 (秒)',0,10,.05)}
    </div>
    <div id="imagesPage" hidden>
      ${select('image','背景图片')}
      <div id="thumbs"></div>
      <div id="pager" hidden><button id="back">上一页</button><span></span><button id="forward">下一页</button></div>
      ${range('imageOpacity','图片不透明度',0,1,.01)}
      ${range('imageBlur','图片模糊 (px)',0,24)}
      ${select('imageFit','图片填充',{cover:'铺满 cover',contain:'完整 contain'})}
      ${select('imagePosition','图片位置',{center:'居中',left:'左',right:'右',top:'上',bottom:'下'})}
      <button id="removeImage">移除背景</button>
    </div>
    <div id="assetsPage">
      <p id="counts"></p>
      <footer><button id="refresh">重新扫描资源</button><button id="diagnose">检查资源</button></footer>
      <div id="diagnostics" role="status"></div>
    </div>
  </div>
  <small id="warning" role="status"></small>
  <footer><button id="reset">恢复默认设置</button><button id="save">保存当前设置</button></footer>
</div>`;
