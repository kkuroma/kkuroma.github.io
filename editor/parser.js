/**
 * Blog File Parser
 * Handles parsing and generating BLOG_*.js files
 */

class BlogParser {
  /** Parse a BLOG_*.js file content and extract the config */
  static parseBlogFile(fileContent) {
    try {
      // Extract the BLOG_CONFIG object using regex
      const configMatch = fileContent.match(/const BLOG_CONFIG = ({[\s\S]*?});/);

      if (!configMatch) {
        throw new Error('BLOG_CONFIG not found in file');
      }

      // Parse the config object (using eval in a safe context)
      const configStr = configMatch[1];
      const config = eval('(' + configStr + ')');

      // Validate required fields
      if (!config.title || !config.date_created || !config.content) {
        throw new Error('Missing required fields (title, date_created, content)');
      }

      return config;
    } catch (error) {
      console.error('Error parsing blog file:', error);
      return null;
    }
  }

  /** Generate a BLOG_*.js file from metadata and content */
  static generateBlogFile(metadata, content) {
    // Escape content for JavaScript string
    const escapedContent = content
      .replace(/\\/g, '\\\\')
      .replace(/`/g, '\\`')
      .replace(/\$/g, '\\$');

    // Format tags array
    const tagsStr = `[${(metadata.tags || []).map(t => `"${t}"`).join(', ')}]`;

    // Build the file content
    return `(function() {
 const BLOG_CONFIG = {
   title: "${metadata.title || 'Untitled'}",
   date_created: "${metadata.date_created || new Date().toISOString().split('T')[0]}",
   date_updated: ${metadata.date_updated ? `"${metadata.date_updated}"` : 'null'},
   tags: ${tagsStr},
   preview_img: ${metadata.preview_img ? `"${metadata.preview_img}"` : 'null'},
   pinned: ${metadata.pinned || false},
   content: \`${escapedContent}\`
 };
 window.BLOG_CONFIG = BLOG_CONFIG;
 })();
 `;
  }

  /** Generate a filename from blog title */
  static generateFilename(title) {
    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    return `BLOG_${slug || 'untitled'}.js`;
  }

  /** Parse tags from comma-separated string */
  static parseTags(tagsStr) {
    return (tagsStr || '').split(',').map(t => t.trim()).filter(Boolean);
  }

  /** Format tags array to comma-separated string */
  static formatTags(tags) {
    return (tags || []).join(', ');
  }
}

// Export for use in other scripts
if (typeof window !== 'undefined') {
  window.BlogParser = BlogParser;
}
