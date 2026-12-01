/* Private current-image export. Originals stay in the storage folder for restore/catalog lookup. */
function unityImagePlan_(headers,rows){
  var state=headers.indexOf('投稿状態'),image=headers.indexOf('サムネ画像ファイル'),poster=headers.indexOf('掲載用ポスター画像（任意）'),visibility=headers.indexOf('一覧公開');
  if(state<0||image<0||poster<0)throw Error('Missing image headers');
  var keep={},exports={};
  rows.forEach(function(row){if(row[state]!=='有効')return;[[image,'thumbnail'],[poster,'poster']].forEach(function(pair){
    var value=String(row[pair[0]]||'');if(!value)return;
    var match=value.match(/^https:\/\/drive\.google\.com\/(?:file\/d\/|open\?id=)([A-Za-z0-9_-]+)/);if(!match)throw Error('Invalid image reference');
    keep[match[1]]=true;if(visibility<0||row[visibility]!=='非公開')exports[match[1]]=pair[1];
  });});return {keep:keep,exports:exports};
}
function syncUnityPrizeImages(){
  var lock=LockService.getScriptLock();lock.waitLock(30000);
  try{
    var book=receiptBook_(),sources=book.getSheets().filter(function(s){return s.getName()==='フォームの回答 1';});if(sources.length!==1)throw Error('Missing responses');
    var rows=sources[0].getDataRange().getValues(),plan=unityImagePlan_(rows.shift(),rows),folder=DriveApp.getFolderById('1dQfIBYPfy4QRQ_a8POME_hI2vaVgTzTx');
    if(folder.getSharingAccess()!==DriveApp.Access.PRIVATE)throw Error('Export folder must be private');
    var existing={},pendingTrash=[],files=folder.getFiles();
    while(files.hasNext()){var f=files.next(),meta;try{meta=JSON.parse(f.getDescription());}catch(_){continue;}if(!meta||meta.kind!=='bingo-unity-export')continue;
      if(!plan.exports[meta.sourceId]||existing[meta.sourceId])pendingTrash.push(f);else existing[meta.sourceId]=f;
    }
    // Validate every source before any removal. A failed read leaves existing files intact.
    var originals={};Object.keys(plan.keep).forEach(function(id){var f=DriveApp.getFileById(id);if(f.isTrashed()||!/^image\/(?:jpeg|png)$/.test(f.getMimeType()))throw Error('Missing original image');originals[id]=f;});
    Object.keys(plan.exports).forEach(function(id){if(existing[id])return;var source=originals[id],copy=source.makeCopy(plan.exports[id]+'_'+id+(source.getMimeType()==='image/png'?'.png':'.jpg'),folder);copy.setDescription(JSON.stringify({kind:'bingo-unity-export',sourceId:id}));});
    pendingTrash.forEach(function(f){f.setTrashed(true);});
    var stored=imageFolder_().getFiles(),removed=0;
    while(stored.hasNext()){var f=stored.next(),meta;try{meta=JSON.parse(f.getDescription());}catch(_){continue;}
      if(meta&&(meta.kind==='bingo-thumbnail'||meta.kind==='bingo-poster')&&meta.state==='claimed'&&!plan.keep[f.getId()]){f.setTrashed(true);removed++;}
    }
    console.log('Unity用画像: '+Object.keys(plan.exports).length+'件 / 旧画像をゴミ箱へ: '+removed+'件');
  }finally{lock.releaseLock();}
}
