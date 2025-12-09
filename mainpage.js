(function() {
  // 防止重複執行
  if (window._customerServiceMainLoaded) {
    console.log('Customer Service Auto Capture: Main page script already loaded, skipping...');
    return;
  }
  window._customerServiceMainLoaded = true;
  
  console.log('Customer Service Auto Capture: Main page script loaded');
  console.log('Current URL:', window.location.href);
  
  // Intercept clicks on "未聯繫" buttons
  document.addEventListener('click', function(e) {
    const target = e.target;
    
    // Check if clicked element is the "未聯繫" button
    if (target.tagName === 'INPUT' && 
        target.type === 'button' && 
        target.value === '未聯繫') {
      
      console.log('未聯繫 button clicked!');
      
      // 找到按鈕所在的 td
      const td = target.closest('td');
      const tdId = td ? td.id : '';
      console.log('TD id:', tdId);
      
      // 立即儲存 storage，讓 popup 可以觸發
      chrome.storage.local.set({
        popupTriggered: true,
        timestamp: Date.now(),
        handlerTdId: tdId,
        handlerName: ''  // 先設空，稍後更新
      }, function() {
        if (chrome.runtime.lastError) {
          console.error('Storage error:', chrome.runtime.lastError);
        } else {
          console.log('Storage set: popupTriggered = true');
          
          // 等待狀態變成「聯繫中」後擷取處理人員
          setTimeout(function() {
            if (td) {
              const span = td.querySelector('span[style*="color:green"], span[style*="green"]');
              if (span) {
                const handlerCode = span.textContent.trim();
                console.log('Found handler code:', handlerCode);
                
                let handlerName = '';
                if (handlerCode === 'eluxB') {
                  handlerName = '小冰';
                } else if (handlerCode === 'eluxD') {
                  handlerName = '岑心';
                } else if (handlerCode === 'eluxE') {
                  handlerName = '婧廷';
                }
                
                // 更新 handlerName
                chrome.storage.local.set({ handlerName: handlerName }, function() {
                  console.log('Handler name updated:', handlerName);
                });
              }
            }
          }, 500);
        }
      });
    }
  }, true);
})();
