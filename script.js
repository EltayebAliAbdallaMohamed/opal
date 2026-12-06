const card = document.querySelector('#entry-card');
const count = document.querySelector('#entry-count');
const previousButton = document.querySelector('#previous-button');
const nextButton = document.querySelector('#next-button');
const searchForm = document.querySelector('#search-form');
const searchInput = document.querySelector('#search-input');
const searchMessage = document.querySelector('#search-message');

let entries = [];
let currentIndex = 0;

function getText(cell) {
  return cell?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
}

function parseEntries(html) {
  const documentFromSource = new DOMParser().parseFromString(html, 'text/html');
  const rows = [...documentFromSource.querySelectorAll('table tr')];
  const parsed = [];
  let category = '';

  for (const row of rows) {
    if (row.classList.contains('category')) {
      category = getText(row);
      continue;
    }

    const cells = [...row.querySelectorAll('td')];
    if (cells.length < 4) continue;

    const [phrase, arabic, example, exampleArabic] = cells.map(getText);
    if (!phrase || !arabic || !example || !exampleArabic) continue;
    parsed.push({ category, phrase, arabic, example, exampleArabic });
  }
  return parsed;
}

function makeTextElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = text;
  return element;
}

function makeDetails(summaryText, contentText) {
  const details = document.createElement('details');
  details.className = 'reveal';
  const summary = makeTextElement('summary', '', summaryText);
  const content = makeTextElement('p', 'reveal-content', contentText);
  details.append(summary, content);
  return details;
}

function renderEntry() {
  if (!entries.length) return;
  const entry = entries[currentIndex];
  card.replaceChildren();
  card.setAttribute('aria-busy', 'false');

  card.append(makeTextElement('p', 'category-label', entry.category || 'Expression'));
  card.append(makeDetails('Show English phrase', entry.phrase));
  card.append(makeTextElement('p', 'translation-label', 'Arabic translation'));
  card.append(makeTextElement('p', 'arabic phrase', entry.arabic));
  card.append(makeDetails('Show English example sentence', entry.example));
  card.append(makeTextElement('p', 'translation-label', 'Arabic example'));
  card.append(makeTextElement('p', 'arabic example', entry.exampleArabic));

  count.textContent = `Entry ${currentIndex + 1} of ${entries.length}`;
  previousButton.disabled = currentIndex === 0;
  nextButton.disabled = currentIndex === entries.length - 1;
}

function showError(message) {
  card.setAttribute('aria-busy', 'false');
  card.replaceChildren(makeTextElement('p', 'error-message', message));
  count.textContent = 'Entries unavailable';
  previousButton.disabled = true;
  nextButton.disabled = true;
}

previousButton.addEventListener('click', () => {
  if (currentIndex > 0) {
    currentIndex -= 1;
    searchMessage.textContent = '';
    renderEntry();
  }
});

nextButton.addEventListener('click', () => {
  if (currentIndex < entries.length - 1) {
    currentIndex += 1;
    searchMessage.textContent = '';
    renderEntry();
  }
});

searchForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const query = searchInput.value.trim().toLocaleLowerCase();
  if (!query) {
    searchMessage.textContent = 'Enter a word or phrase to search.';
    searchInput.focus();
    return;
  }

  const foundIndex = entries.findIndex((entry) =>
    [entry.phrase, entry.arabic, entry.example, entry.exampleArabic, entry.category]
      .some((value) => value.toLocaleLowerCase().includes(query))
  );

  if (foundIndex === -1) {
    searchMessage.textContent = `No matching entry found for “${searchInput.value.trim()}”.`;
    return;
  }

  currentIndex = foundIndex;
  searchMessage.textContent = '';
  renderEntry();
});

async function loadEntries() {
  try {
    const configResponse = await fetch('data.json');
    if (!configResponse.ok) throw new Error('Could not load data.json.');
    const config = await configResponse.json();
    const sourceResponse = await fetch(config.sourceUrl);
    if (!sourceResponse.ok) throw new Error('Could not load the expression source.');
    entries = parseEntries(await sourceResponse.text());
    if (!entries.length) throw new Error('No expression entries were found in the source.');
    renderEntry();
  } catch (error) {
    console.error(error);
    showError('We could not load the expression list. Please check your connection and try again.');
  }
}

loadEntries();
