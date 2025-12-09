(function() {
  // 防止重複執行
  if (window._customerServicePopupLoaded) {
    console.log('Customer Service Auto Capture: Popup script already loaded, skipping...');
    return;
  }
  window._customerServicePopupLoaded = true;
  
  console.log('Popup script loaded!');
  console.log('Current URL:', window.location.href);
  
  // Check storage
  chrome.storage.local.get(['popupTriggered', 'timestamp'], function(result) {
    if (chrome.runtime.lastError) {
      console.error('Storage read error:', chrome.runtime.lastError);
      return;
    }
    
    console.log('Storage retrieved:', result);
    
    if (result.popupTriggered && result.timestamp && (Date.now() - result.timestamp < 10000)) {
      console.log('Auto-extracting data from popup...');
      
      // 等待頁面載入 + 等待 mainpage.js 更新 handlerName
      setTimeout(function() {
        // 再次讀取 storage 以取得更新後的 handlerName
        chrome.storage.local.get(['handlerName'], function(result2) {
          const handlerName = result2.handlerName || '';
          console.log('Handler name from storage:', handlerName);
          
          // 清除標記
          chrome.storage.local.remove(['popupTriggered', 'timestamp', 'handlerName', 'handlerTdId'], function() {
            console.log('Storage cleared');
          });
          
          extractData(handlerName);
        });
      }, 2000);  // 等 2 秒確保 handlerName 已更新
    } else {
      console.log('Popup not triggered by extension or timeout exceeded');
      if (result.timestamp) {
        console.log('Time diff:', Date.now() - result.timestamp, 'ms');
      }
    }
  });
  
  function extractData(handlerName) {
    console.log('Starting data extraction...');
    console.log('Handler name:', handlerName);
    
    // 嘗試多種選擇器
    let rows = document.querySelectorAll('tr.black13[bgcolor="#F0E1D2"]');
    console.log('Found rows with selector 1:', rows.length);
    
    if (rows.length < 2) {
      rows = document.querySelectorAll('tr.black13');
      console.log('Found rows with selector 2:', rows.length);
    }
    
    if (rows.length < 2) {
      console.error('Not enough data rows found');
      console.log('Page HTML preview:', document.body.innerHTML.substring(0, 2000));
      alert('無法找到資料列，請確認頁面已完全載入');
      return;
    }
    
    try {
      const firstRow = rows[0];
      const cells1 = firstRow.querySelectorAll('td');
      
      if (cells1.length < 2) {
        console.error('First row does not have enough cells');
        return;
      }
      
      const caseNumber = cells1[0].textContent.trim();
      const htmlContent = cells1[1].innerHTML;
      
      console.log('Case number:', caseNumber);
      console.log('HTML content:', htmlContent);
      
      const parts = htmlContent.split('<br>');
      const companyInfo = parts[0] ? parts[0].replace(/<[^>]*>/g, '').trim() : '';
      const phoneNumber = parts[1] ? parts[1].replace(/<[^>]*>/g, '').trim() : '';
      
      const secondRow = rows[1];
      const cells2 = secondRow.querySelectorAll('td');
      const description = cells2.length >= 2 ? cells2[1].textContent.trim() : '';
      
      const data = {
        caseNumber: caseNumber,
        companyInfo: companyInfo,
        phoneNumber: phoneNumber,
        description: description,
        handlerName: handlerName
      };
      
      console.log('Extracted data:', data);
      
      if (!data.caseNumber) {
        alert('無法擷取案件編號，請確認頁面格式');
        return;
      }
      
      console.log('Sending data via background script...');
      
      chrome.runtime.sendMessage({
        action: 'sendToSheet',
        data: data
      }, function(response) {
        if (chrome.runtime.lastError) {
          console.error('Message error:', chrome.runtime.lastError);
          alert('傳送失敗: ' + chrome.runtime.lastError.message);
        } else if (response && response.success) {
          console.log('Data sent successfully via background', response);
          alert('資料已傳送！\n案件編號: ' + data.caseNumber + '\n處理人員: ' + (data.handlerName || '無') + '\n\n請至 Google Sheets 確認');
        } else {
          console.error('Send failed:', response);
          alert('傳送失敗: ' + (response ? response.error : '未知錯誤'));
        }
      });
      
    } catch (error) {
      console.error('Extraction error:', error);
      alert('資料擷取錯誤: ' + error.message);
    }
  }
})();
