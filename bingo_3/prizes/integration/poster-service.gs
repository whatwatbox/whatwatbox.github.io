/* Private poster storage. No public image endpoint or sharing changes. */
function posterBytesInfo_(bytes) {
  var u = bytes.map(function(b) { return b & 255; });
  if (u.length > 24 && u.slice(0,8).join(',') === '137,80,78,71,13,10,26,10'
      && u.slice(12,16).join(',') === '73,72,68,82') {
    var number = function(i) { return u[i]*16777216 + u[i+1]*65536 + u[i+2]*256 + u[i+3]; };
    return {width:number(16),height:number(20),type:'image/png'};
  }
  if (u[0] === 255 && u[1] === 216 && u[u.length-2] === 255 && u[u.length-1] === 217) {
    var dimensions = prizeJpegDimensions_(bytes);
    dimensions.type = 'image/jpeg';
    return dimensions;
  }
  throw Error('ポスターはPNGまたはJPEGをご利用ください。');
}
function validatePosterBytes_(bytes) {
  if (!bytes.length || bytes.length > 5*1024*1024) throw Error('ポスターは5MB以下にしてください。');
  var info = posterBytesInfo_(bytes);
  if (!info.width || !info.height || info.width*4 !== info.height*3) throw Error('ポスターは縦長3:4にしてください。');
  if (info.width > 1200 || info.height > 1600) throw Error('ポスターは最大1200×1600pxにしてください。');
  return info;
}
function saveSubmissionPoster_(data, draftId, root) {
  if (!data) return '';
  if (typeof data !== 'string' || data.length > 6990540
      || !/^data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(data)) throw Error('ポスター画像をご確認ください。');
  var bytes = Utilities.base64Decode(data.split(',')[1]), info = validatePosterBytes_(bytes);
  var hash = imageHash_(data);
  if (root.posterHash === hash && root.posterFileId) {
    try {
      var previous = DriveApp.getFileById(root.posterFileId), previousMeta = JSON.parse(previous.getDescription());
      if (previousMeta.kind === 'bingo-poster' && previousMeta.rootId === root.id && !previous.isTrashed()) return previous.getId();
    } catch (_) {}
  }
  var props = PropertiesService.getScriptProperties(), day = Utilities.formatDate(new Date(),'UTC','yyyy-MM-dd');
  var counter = JSON.parse(props.getProperty('POSTER_UPLOAD_COUNT') || '{}');
  if (counter.day !== day) counter = {day:day,count:0};
  if (counter.count >= 100) throw Error('LIMIT');
  counter.count++; props.setProperty('POSTER_UPLOAD_COUNT',JSON.stringify(counter));
  var file = imageFolder_().createFile(Utilities.newBlob(bytes,info.type,'poster-'+draftId+(info.type==='image/png'?'.png':'.jpg')));
  file.setDescription(JSON.stringify({kind:'bingo-poster',state:'pending',draftId:draftId,rootId:root.id,created:Date.now()}));
  root.posterHash = hash; root.posterFileId = file.getId();
  return file.getId();
}
function applySubmissionPoster_(sheet, row, headers, read, draft, draftId) {
  var column = headers.indexOf('掲載用ポスター画像（任意）');
  if (column < 0) return;
  if (draft.snapshot.posterRemove) { sheet.getRange(row,column+1).setValue(''); return; }
  var submitted = read('掲載用ポスター画像（任意）'), file;
  if (submitted) {
    var match = submitted.match(/^https:\/\/drive\.google\.com\/(?:open\?id=|file\/d\/)([A-Za-z0-9_-]+)/);
    if (!match) throw Error('ポスター画像の保存先をご確認ください。');
    file = DriveApp.getFileById(match[1]);
    if (file.getSize() > 5*1024*1024) throw Error('ポスターは5MB以下にしてください。');
    validatePosterBytes_(file.getBlob().getBytes());
  } else if (draft.snapshot.posterFileId) {
    file = DriveApp.getFileById(draft.snapshot.posterFileId);
    var meta = JSON.parse(file.getDescription());
    if (meta.kind !== 'bingo-poster' || meta.rootId !== draft.rootId) throw Error('ポスター画像の関連付けをご確認ください。');
    meta.state = 'claimed'; file.setDescription(JSON.stringify(meta));
    sheet.getRange(row,column+1).setValue(file.getUrl());
  }
}
function cleanupPendingPosters_() {
  var files = imageFolder_().getFiles(), cutoff = Date.now()-7*86400000;
  while (files.hasNext()) {
    var file = files.next();
    if (!/^poster-[a-f0-9]{32}\.(?:png|jpg)$/.test(file.getName())) continue;
    try {
      var meta = JSON.parse(file.getDescription());
      if (meta.kind === 'bingo-poster' && meta.state === 'pending' && meta.created < cutoff) file.setTrashed(true);
    } catch (_) {}
  }
}
