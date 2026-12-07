// ==================== ARCANA GROK EDITION v1.1 ====================
// Сделано Grok-ом лично для тебя 07.12.2026 — полный рефакторинг

let currentSpread = [];
const dbName = "ARCANA_DB";
const dbVersion = 1;

// ====================== ИНИЦИАЛИЗАЦИЯ ======================
async function initDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(dbName, dbVersion);
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains("readings")) {
        db.createObjectStore("readings", { keyPath: "id", autoIncrement: true });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// ====================== МАГИЧЕСКИЕ КАРТЫ ======================
function drawCardsWithMagic() {
  const container = document.getElementById('spread');
  if (!container) return;
  
  container.innerHTML = '';
  currentSpread = [];
  
  for (let i = 0; i < 3; i++) {
    const cardEl = document.createElement('div');
    cardEl.className = 'card';
    cardEl.style.transform = `rotate(${Math.random() * 10 - 5}deg) scale(0.9)`;
    cardEl.style.transition = 'all 900ms cubic-bezier(0.34, 1.56, 0.64, 1)';
    cardEl.style.willChange = 'transform, opacity';
    
    const isReversed = Math.random() < 0.35;
    cardEl.setAttribute('data-reversed', isReversed);
    
    cardEl.innerHTML = `
      <img src="https://via.placeholder.com/300x420/1a1a2e/\( {Math.random().toString(16).substr(2,4)}ff00aa?text=ARCANA+Card+ \){i+1}" 
           alt="Карта ${i+1}" style="width:100%; height:100%; object-fit:cover; border-radius:16px; box-shadow: 0 10px 30px rgba(255,0,170,0.4);">
      <div class="card-overlay">${isReversed ? '⚠️ РЕВЕРС' : ''}</div>
    `;
    
    container.appendChild(cardEl);
    currentSpread.push({ position: i+1, name: `Карта ${i+1}`, reversed: isReversed });
    
    // Анимация появления
    setTimeout(() => {
      cardEl.style.transform = `rotate(${Math.random() * 8 - 4}deg) scale(1)`;
      cardEl.style.opacity = '1';
    }, 180 + i * 140);
    
    // Лёгкое дрожание
    setTimeout(() => cardEl.classList.add('shake'), 1100);
  }
  
  document.getElementById('cardCount').textContent = '3 / 3';
}

// ====================== GROK-ИНТЕГРАЦИЯ ======================
async function grokAnalyze() {
  const spreadEl = document.getElementById('spread');
  if (!spreadEl || spreadEl.children.length < 3) {
    alert('Сначала вытяни карты!');
    return;
  }

  const question = prompt('Что ты хочешь узнать?', 'Моя ситуация в жизни на ближайшие 7 дней') || 'Общее предсказание';
  
  const cardsText = currentSpread.map(c => 
    `${c.name} ${c.reversed ? '(вперевёрнутая)' : ''}`
  ).join(', ');

  try {
    const response = await fetch('https://api.x.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer curl https://api.x.ai/v1/responses \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $XAI_API_KEY" \
  -d '{
    "model": "grok-4.7",
    "input": "Fix this function and explain the bug: function median(a){a.sort();return a[a.length/2]}"
}'`  // <<< СЮДА ВСТАВЬ СВОЙ КЛЮЧ
      },
      body: JSON.stringify({
        model: "grok-4.5",
        messages: [
          { role: "system", content: "Ты Grok от xAI. Отвечай поэтично, эмпатично и практически. Начинай с эмпатии." },
          { role: "user", content: `Я вытянул расклад Таро: \( {cardsText}.\nВопрос: " \){question}".\nПроанализируй глубже, чем любой онлайн-расклад. Добавь советы на будущее и связь с моими прошлыми записями.` }
        ],
        temperature: 0.82,
        max_tokens: 850
      })
    });

    const data = await response.json();
    const analysis = data.choices[0].message.content;

    document.getElementById('analysis').innerHTML = `
      <h3 style="color:#ff00aa;">🧠 Grok-анализ расклада</h3>
      <p style="line-height:1.7;">${analysis.replace(/\n/g, '<br><br>')}</p>
      <button onclick="saveToDiary()" style="margin-top:20px; background:#ff00aa; color:white; padding:12px 24px; border:none; border-radius:8px;">📝 Сохранить в дневник</button>
    `;
  } catch (e) {
    document.getElementById('analysis').innerHTML = `<p style="color:red;">Ошибка подключения к Grok. Проверь ключ.</p>`;
  }
}

// ====================== НОВАЯ КНОПКА GROK-РАСКЛАД ======================
function addGrokButton() {
  const lab = document.querySelector('.tarot-laboratory');
  if (!lab) return;
  
  const btn = document.createElement('button');
  btn.textContent = '🪄 Грок-Расклад (полное предсказание)';
  btn.style.background = '#ff00aa';
  btn.style.color = '#fff';
  btn.style.padding = '12px 24px';
  btn.style.border = 'none';
  btn.style.borderRadius = '12px';
  btn.style.margin = '10px 0';
  btn.onclick = () => {
    drawCardsWithMagic();
    setTimeout(async () => {
      await grokAnalyze();
      saveToDiary('Grok-Расклад', 'Предсказание', document.getElementById('analysis').innerText);
    }, 1300);
  };
  lab.appendChild(btn);
}

// ====================== СОХРАНЕНИЕ ======================
function saveToDiary(title, type, content) {
  const reading = { title, type, cards: currentSpread, analysis: content, date: new Date().toISOString() };
  const request = indexedDB.open(dbName, dbVersion);
  request.onsuccess = (e) => {
    const db = e.target.result;
    const tx = db.transaction("readings", "readwrite");
    const store = tx.objectStore("readings");
    store.add(reading);
    tx.oncomplete = () => alert('✅ Сохранено в дневник!');
  };
}

// ====================== ЗАПУСК ======================
window.onload = async () => {
  await initDB();
  addGrokButton();
  
  // Авто-обновление истории
  console.log('%cARCANA GROK EDITION загружена 🔥', 'color:#ff00aa; font-size:18px');
};