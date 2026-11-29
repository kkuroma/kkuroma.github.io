/**
 * Blog Editor
 * Main logic for the blog editor interface
 */

class BlogEditor {
  /** Creates the editor, restoring theme/variant/fontSize shared with the site. */
  constructor() {
    this.mode = 'edit'; // 'edit' or 'preview' mode (narrow screens only)
    // Share theme/variant/fontSize with the main site via StateManager (website.js)
    const saved = window.stateManager ? window.stateManager.getState() : {};
    this.theme = (typeof THEMES !== 'undefined' && THEMES[saved.theme]) ? saved.theme : DEFAULT_THEME;
    this.variantMode = saved.variant || 'dark';
    this.variant = this.getEffectiveVariant();
    this.fontSize = saved.fontSize || 'medium';
    this.metadata = {
      title: '',
      date_created: '',
      date_updated: null,
      tags: [],
      preview_img: null,
      pinned: false
    };
    this.content = '';
    this.previewGenerator = null;

    this.init();
  }

  /** Wires up the editor: appearance popover, listeners, and default date. */
  init() {
    this.populateDropdowns();
    this.applyTheme();
    this.applyFontSize();
    this.attachEventListeners();
    this.setDefaultDate();
    this.updateCharCount();
    this.renderLivePreview();
    // Keep the toggle label honest across breakpoint crossings
    window.matchMedia('(max-width: 1023px)').addEventListener('change', () => {
      if (!this.isNarrow()) {
        this.mode = 'edit';
        document.getElementById('toggle-mode-text').textContent = 'Preview';
        document.getElementById('edit-mode').classList.remove('hidden');
        document.getElementById('preview-mode').classList.remove('active');
      }
    });
    const loading = document.getElementById('editor-loading');
    if (loading) loading.remove();
  }

  /** Fills the appearance popover (palette swatches + mode/size segments) with the same controls the main site's "Aa" menu renders. */
  populateDropdowns() {
    const swRow = document.getElementById('editor-swatches');
    if (typeof THEMES !== 'undefined') {
      Object.keys(THEMES).forEach(name => {
        const sw = document.createElement('button');
        sw.className = 'swatch' + (name === this.theme ? ' active' : '');
        sw.dataset.theme = name;
        sw.title = name;
        sw.style.background = `linear-gradient(135deg, ${THEMES[name].light.primary} 50%, ${THEMES[name].dark.primary} 50%)`;
        sw.onclick = (e) => { e.preventDefault(); this.selectTheme(name); };
        swRow.appendChild(sw);
      });
    }
    Appearance.segment(document.getElementById('editor-mode-seg'), Appearance.modes, this.variantMode, v => this.selectVariant(v));
    Appearance.segment(document.getElementById('editor-size-seg'), Appearance.sizes, this.fontSize, v => this.selectFontSize(v));
  }

  /** Switches the theme, applies it, and persists the choice. */
  selectTheme(name) {
    this.theme = name;
    this.applyTheme();
    this.syncSettingsMenu();
  }

  /** Switches the color variant (light/dark/system), applies it, and persists it. */
  selectVariant(mode) {
    this.variantMode = mode;
    this.variant = this.getEffectiveVariant();
    this.applyTheme();
    if (window.stateManager) window.stateManager.setState('variant', this.variantMode);
    this.syncSettingsMenu();
  }

  /** Switches the font size, applies it, and persists the choice. */
  selectFontSize(size) {
    this.fontSize = size;
    this.applyFontSize();
    if (window.stateManager) window.stateManager.setState('fontSize', this.fontSize);
    this.syncSettingsMenu();
  }

  /** Reflects current theme/variant/size onto the popover without rebuilding it. */
  syncSettingsMenu() {
    document.querySelectorAll('#settings-menu .swatch').forEach(b =>
      b.classList.toggle('active', b.dataset.theme === this.theme));
    const cur = { mode: this.variantMode, size: this.fontSize };
    document.querySelectorAll('#settings-menu .seg').forEach(seg => {
      seg.querySelectorAll('.seg-btn').forEach(b =>
        b.classList.toggle('active', b.dataset.value === cur[seg.dataset.group]));
    });
  }

  /** Resolves 'system' variant to the OS preference, else the chosen variant. */
  getEffectiveVariant() { return Appearance.variant(this.variantMode); }

  /** Applies the current theme palette to CSS variables and syncs the boot cache. */
  applyTheme() { Appearance.applyTheme(this.theme, this.variant); }

  /** Sets the base font size CSS variable from the current fontSize key. */
  applyFontSize() { Appearance.applyFontSize(this.fontSize); }

  /** Defaults the creation-date input to today's date. */
  setDefaultDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('date-created-input').value = today;
  }

  /** Binds all toolbar, input, and appearance-control event listeners. */
  attachEventListeners() {
    const $ = id => document.getElementById(id);
    $('upload-btn').addEventListener('click', () => $('file-input').click());
    $('file-input').addEventListener('change', (e) => this.handleFileUpload(e));
    $('export-btn').addEventListener('click', () => this.exportBlog());
    $('clear-btn').addEventListener('click', () => {
      if (confirm('Are you sure you want to clear all fields? This cannot be undone.')) this.clearEditor();
    });

    // Outside click closes the appearance popover
    document.addEventListener('click', (e) => {
      const settings = document.getElementById('settings-menu');
      if (settings && settings.open && !settings.contains(e.target)) {
        settings.removeAttribute('open');
      }
    });

    // Mode toggle (narrow screens where the panes stack)
    document.getElementById('toggle-mode-btn').addEventListener('click', () => {
      this.toggleMode();
    });

    // Character count
    document.getElementById('content-textarea').addEventListener('input', () => {
      this.updateCharCount();
      this.renderLivePreview();
    });

    // Scroll sync between the two panes (wide screens only)
    const editPane = document.getElementById('edit-mode');
    const previewPane = document.getElementById('preview-mode');
    // Scroll events do not bubble, so the textarea needs its own listener
    // alongside the pane wrappers (either may be the actual scroller)
    const textarea = document.getElementById('content-textarea');
    [editPane, textarea].forEach(el => {
      el.addEventListener('scroll', () => this.syncPreviewScroll(editPane));
    });
    previewPane.addEventListener('scroll', () => this.syncPreviewScroll(previewPane));

    // Metadata edits also refresh the preview (title, dates, tags, image, pin)
    ['title-input', 'date-created-input', 'date-updated-input', 'tags-input',
     'preview-img-input', 'pinned-input'].forEach(id => {
      document.getElementById(id).addEventListener('input', () => this.renderLivePreview());
    });
  }

  /** Whether the viewport is below the split-pane breakpoint. */
  isNarrow() {
    return window.matchMedia('(max-width: 1023px)').matches;
  }

  /** Toggles between edit and preview modes on narrow screens. */
  toggleMode() {
    const toEdit = this.mode === 'preview';
    this.mode = toEdit ? 'edit' : 'preview';
    document.getElementById('toggle-mode-text').textContent = toEdit ? 'Preview' : 'Edit';
    document.getElementById('edit-mode').classList.toggle('hidden', !toEdit);
    document.getElementById('preview-mode').classList.toggle('active', !toEdit);
    if (!toEdit) this.renderPreviewNow();
  }

  /** Refreshes the character-count readout from the content textarea. */
  updateCharCount() {
    const textarea = document.getElementById('content-textarea');
    const count = textarea.value.length;
    document.getElementById('char-count').textContent = count.toLocaleString();
  }

  /** Re-renders the live preview pane from the current metadata and content. */
  renderLivePreview() {
    clearTimeout(this._previewTimer);
    this._previewTimer = setTimeout(() => this.renderPreviewNow(), 250);
  }

  /** Renders the live preview: header, parsed markdown body, and footer. */
  async renderPreviewNow() {
    // Collect current data
    this.collectMetadata();
    this.content = document.getElementById('content-textarea').value;

    // Clear preview container
    const container = document.getElementById('preview-container');
    container.innerHTML = '';

    // Create preview wrapper
    const previewWrapper = document.createElement('div');
    previewWrapper.className = 'preview-wrapper';

    // Create header section
    const header = document.createElement('div');
    header.className = 'preview-header';
    const title = document.createElement('h1');
    title.textContent = this.metadata.title || 'Untitled Blog Post';
    title.style.color = 'var(--primary)';
    const subtitle = document.createElement('p');
    subtitle.textContent = this.dateLine(false);
    subtitle.style.color = 'var(--subtext0)';
    header.appendChild(title);
    header.appendChild(subtitle);

    // Create content section
    const contentBox = document.createElement('div');
    contentBox.className = 'preview-content-box';

    const contentBody = document.createElement('div');
    contentBody.className = 'preview-content markdown-content';

    // Parse markdown (lazy-load KaTeX if needed)
    const parser = new MarkdownParser(this.theme, this.variant);
    await MarkdownParser.loadKatexIfNeeded(this.content);
    contentBody.innerHTML = parser.parse(this.content || '*No content yet. Start writing in edit mode!*');

    // Add syntax highlighting
    if (typeof Prism !== 'undefined') {
      Prism.highlightAllUnder(contentBody);
    }

    contentBox.appendChild(contentBody);

    // Stamp each rendered block with the source line it came from so the
    // scroll sync can map textarea lines to preview positions
    this.tagSourceLines(contentBody, this.content || '');

    // Create footer section
    const footer = document.createElement('div');
    footer.className = 'preview-footer';

    if (this.metadata.tags && this.metadata.tags.length > 0) {
      const tagsDiv = document.createElement('div');
      tagsDiv.className = 'preview-tags';
      this.metadata.tags.forEach(tag => {
        const tagSpan = document.createElement('span');
        tagSpan.className = 'preview-tag';
        tagSpan.textContent = tag;
        tagsDiv.appendChild(tagSpan);
      });
      footer.appendChild(tagsDiv);
    }

    const footerText = document.createElement('div');
    footerText.textContent = this.dateLine(true);
    footerText.style.color = 'var(--subtext0)';
    footerText.style.marginTop = '1rem';
    footer.appendChild(footerText);

    // Assemble preview
    previewWrapper.appendChild(header);
    previewWrapper.appendChild(contentBox);
    previewWrapper.appendChild(footer);
    container.appendChild(previewWrapper);
  }

  /** Maps each top-level rendered block in the preview body to the source line it was parsed from, recorded as data-source-line on the element. */
  tagSourceLines(body, source) {
    const blocks = Array.from(body.children);
    if (!blocks.length || !source.trim()) return;

    // Walk the source, recording the line index where each block starts
    const lines = source.split('\n');
    const starts = [];
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      if (line.trim().startsWith('```')) {
        starts.push(i);
        i++;
        while (i < lines.length && !lines[i].trim().startsWith('```')) i++;
        i++; // closing fence
        continue;
      }
      if (line.trim().startsWith('$$')) {
        starts.push(i);
        i++;
        while (i < lines.length && !lines[i].trim().endsWith('$$')) i++;
        i++;
        continue;
      }
      if (line.trim() === '') { i++; continue; }
      // Heading or paragraph: one block until a blank line or block start
      starts.push(i);
      i++;
      while (i < lines.length && lines[i].trim() !== '' &&
             !lines[i].trim().startsWith('```') && !lines[i].trim().startsWith('$$')) i++;
    }

    this._anchorLines = starts;

    // Pair anchors with rendered children in order; when counts diverge,
    // spread each block across the anchor range it covers
    if (blocks.length === starts.length) {
      blocks.forEach((b, k) => { b.dataset.sourceLine = starts[k]; });
    } else {
      blocks.forEach((b, k) => {
        const from = Math.floor(k * starts.length / blocks.length);
        b.dataset.sourceLine = starts[Math.min(from, starts.length - 1)];
      });
    }
  }

  /** Measures the pixel top of each given source line inside the textarea, accounting for soft-wrapped lines, using an off-screen mirror element. */
  measureLineTops(textarea, lineIdxs) {
    const cs = getComputedStyle(textarea);
    const mirror = document.createElement('div');
    ['fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight', 'tabSize',
     'paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight',
     'borderLeftWidth', 'borderRightWidth', 'boxSizing'].forEach(k => { mirror.style[k] = cs[k]; });
    mirror.style.cssText += ';position:absolute;visibility:hidden;top:0;left:-9999px;' +
      'white-space:pre-wrap;overflow-wrap:break-word;word-wrap:break-word;height:auto;' +
      `width:${textarea.clientWidth + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth)}px`;
    document.body.appendChild(mirror);

    const lines = textarea.value.split('\n');
    const tops = [];
    let prev = 0;
    let text = '';
    lineIdxs.forEach(idx => {
      text += lines.slice(prev, idx).map(l => l + '\n').join('');
      prev = idx;
      mirror.textContent = text + '\u200b';
      // Height of everything before this line minus the probe line itself
      const probe = parseFloat(cs.lineHeight) || 16;
      tops.push(mirror.scrollHeight - probe - parseFloat(cs.paddingBottom));
    });
    mirror.textContent = textarea.value + '\u200b';
    const total = mirror.scrollHeight;
    document.body.removeChild(mirror);
    return { tops, total };
  }

  /** Syncs the two panes in both directions with a piecewise-linear map between anchor pairs: each markdown block start (heading, code/math fence, or blank-line paragraph) in the textarea and its rendered block in the preview. */
  syncPreviewScroll(src) {
    if (this._syncingScroll || this.isNarrow()) return;
    const editPane = document.getElementById('edit-mode');
    const previewPane = document.getElementById('preview-mode');
    const textarea = document.getElementById('content-textarea');
    if (!editPane || !previewPane || !textarea) return;

    const blocks = Array.from(previewPane.querySelectorAll('[data-source-line]'));
    if (!blocks.length) return;

    // Editor scroller: the textarea if it scrolls itself, else its wrapper
    const taScrolls = textarea.scrollHeight > textarea.clientHeight + 1;
    const edScroller = taScrolls ? textarea : editPane;
    const edBase = taScrolls ? 0
      : textarea.getBoundingClientRect().top - editPane.getBoundingClientRect().top + editPane.scrollTop;

    // Editor anchors (dedupe lines; blocks may share one when counts diverge)
    const lineIdxs = Array.from(new Set(blocks.map(b => Number(b.dataset.sourceLine)))).sort((a, b) => a - b);
    const m = this.measureLineTops(textarea, lineIdxs);
    const topOfLine = new Map(lineIdxs.map((l, i) => [l, m.tops[i] + edBase]));

    const pBase = previewPane.getBoundingClientRect().top - previewPane.scrollTop;
    const E = [0], P = [0];
    blocks.forEach(b => {
      const e = topOfLine.get(Number(b.dataset.sourceLine));
      const p = b.getBoundingClientRect().top - pBase;
      if (e > E[E.length - 1] && p > P[P.length - 1]) { E.push(e); P.push(p); }
    });
    E.push(m.total + edBase);
    P.push(previewPane.scrollHeight);

    const map = (v, from, to) => {
      let k = 0;
      while (k < from.length - 2 && v >= from[k + 1]) k++;
      const span = Math.max(1, from[k + 1] - from[k]);
      const f = Math.min(1, Math.max(0, (v - from[k]) / span));
      return to[k] + f * (to[k + 1] - to[k]);
    };

    this._syncingScroll = true;
    if (src === previewPane) {
      edScroller.scrollTop = Math.max(0, map(previewPane.scrollTop, P, E));
    } else {
      previewPane.scrollTop = Math.max(0, map(edScroller.scrollTop, E, P));
    }
    requestAnimationFrame(() => requestAnimationFrame(() => { this._syncingScroll = false; }));
  }

  /** Builds the date + read-time line for the preview header or footer. */
  dateLine(parenUpdated) {
    const date = this.metadata.date_created
      ? new Date(this.metadata.date_created).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
      : 'No date';
    let updated = '';
    if (this.metadata.date_updated) {
      const short = new Date(this.metadata.date_updated).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
      updated = parenUpdated ? ` (Updated ${short})` : ` · Updated ${short}`;
    }
    return `${date}${updated} · ${this.calculateReadingTime(this.content)} read`;
  }

  /** Reads the metadata form fields into this.metadata. */
  collectMetadata() {
    const $ = id => document.getElementById(id);
    Object.assign(this.metadata, {
      title: $('title-input').value,
      date_created: $('date-created-input').value,
      date_updated: $('date-updated-input').value || null,
      tags: BlogParser.parseTags($('tags-input').value),
      preview_img: $('preview-img-input').value || null,
      pinned: $('pinned-input').checked,
    });
  }

  /** Estimates reading time from a markdown string at 250 words per minute. */
  calculateReadingTime(md) {
    return `${Math.ceil(md.split(/\s+/).filter(Boolean).length / 250)} min`;
  }

  /** Handles a BLOG_*.js file upload, parsing it and loading it into the form. */
  handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    // Validate file extension
    if (!file.name.endsWith('.js')) {
      alert('Please upload a valid .js file (BLOG_*.js format)');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const fileContent = e.target.result;
      const config = BlogParser.parseBlogFile(fileContent);

      if (!config) {
        alert('Failed to parse blog file. Please ensure it\'s a valid BLOG_*.js file.');
        return;
      }

      // Populate fields
      this.loadConfig(config);
      this.renderLivePreview();
      alert('Blog loaded successfully!');
    };

    reader.onerror = () => {
      alert('Failed to read file');
    };

    reader.readAsText(file);

    // Reset file input
    event.target.value = '';
  }

  /** Populates the editor form and content from a parsed blog config. */
  loadConfig(config) {
    const $ = id => document.getElementById(id);
    $('title-input').value = config.title || '';
    $('date-created-input').value = config.date_created || '';
    $('date-updated-input').value = config.date_updated || '';
    $('tags-input').value = BlogParser.formatTags(config.tags || []);
    $('preview-img-input').value = config.preview_img || '';
    $('pinned-input').checked = config.pinned || false;
    $('content-textarea').value = config.content || '';
    this.updateCharCount();
    this.renderLivePreview();
  }

  /** Validates the form, generates a BLOG_*.js file, and downloads it. */
  exportBlog() {
    // Collect data
    this.collectMetadata();
    this.content = document.getElementById('content-textarea').value;

    // Validate required fields
    if (!this.metadata.title) {
      alert('Please enter a blog title');
      return;
    }

    if (!this.metadata.date_created) {
      alert('Please enter a creation date');
      return;
    }

    if (!this.content) {
      alert('Please write some content');
      return;
    }

    // Generate file
    const fileContent = BlogParser.generateBlogFile(this.metadata, this.content);
    const filename = BlogParser.generateFilename(this.metadata.title);

    // Download file
    const blob = new Blob([fileContent], { type: 'text/javascript' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    alert(`Exported as ${filename}`);
  }

  /** Clears every form field and resets the creation date to today. */
  clearEditor() {
    ['title-input', 'date-updated-input', 'tags-input', 'preview-img-input', 'content-textarea']
      .forEach(id => { document.getElementById(id).value = ''; });
    document.getElementById('pinned-input').checked = false;
    this.setDefaultDate();
    this.updateCharCount();
    this.renderLivePreview();
  }
}

// Initialize editor when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  window.blogEditor = new BlogEditor();
});
