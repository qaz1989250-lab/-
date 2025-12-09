// Google Apps Script URL (最終版)
const WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbxyxTtLwarmqTFqF3V9bBo6Vn0ZBy0gkwGHjje_M04MrmE42AbJQ9pghhrKN3PgliBIFg/exec';

// 監聽來自 content script 的訊息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Background: Message received', request);
  
  if (request.action === 'sendToSheet') {
    console.log('Background: Sending data to Google Sheets:', request.data);
    
    // 使用 GET 請求搭配 URL 參數
    const params = new URLSearchParams({
      caseNumber: request.data.caseNumber || '',
      companyInfo: request.data.companyInfo || '',
      phoneNumber: request.data.phoneNumber || '',
      description: request.data.description || '',
      handlerName: request.data.handlerName || ''  // 新增處理人員
    });
    
    const url = `${WEBAPP_URL}?${params.toString()}`;
    console.log('Background: Sending GET request to:', url);
    
    fetch(url, {
      method: 'GET',
      redirect: 'follow'
    })
    .then(response => {
      console.log('Background: Response status:', response.status);
      return response.text();
    })
    .then(text => {
      console.log('Background: Response text:', text);
      try {
        const result = JSON.parse(text);
        console.log('Background: Parsed result:', result);
        sendResponse({ success: result.success !== false, data: result });
      } catch (e) {
        console.log('Background: Response is not JSON');
        sendResponse({ success: true, raw: text });
      }
    })
    .catch(error => {
      console.error('Background: Fetch error:', error);
      sendResponse({ success: false, error: error.toString() });
    });
    
    return true;
  }
});

// 監聽標籤頁更新
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    console.log('Page loaded:', tab.url);
  }
});
