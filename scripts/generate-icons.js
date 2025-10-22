import * as fs from 'node:fs';
import * as path from 'node:path';

import { $ } from 'execa';
import fsExtra from 'fs-extra';
import { glob } from 'glob';
import { parse } from 'node-html-parser';

/**
 * Main class responsible for generating SVG icons in sprite format,
 */
class IconGenerator {
  constructor() {
    // Gets the current project directory
    const cwd = process.cwd();

    // Configuration of all paths used by the generator
    this.config = {
      cwd, // Project root directory
      inputBaseDir: path.join(cwd, 'src', 'assets', 'svgs'), // Base directory for SVG files
      iconDirs: [
        path.join(cwd, 'src', 'assets', 'svgs', 'icons'), // Icons directory
        path.join(cwd, 'src', 'assets', 'svgs', 'pages'), // Pages directory
      ],
      iconComponentDir: path.join(cwd, 'src', 'components', 'IconView'), // Icon component directory
      svgOutputDir: path.join(cwd, 'public'), // Where to save SVG sprites
      constantsOutputPath: path.join(cwd, 'src', 'components', 'IconView', 'constants.ts'), // Type definitions file
    };

    // Checks if verbose mode is activated via command line arguments
    this.shouldVerboseLog = process.argv.includes('--log=verbose');
    // Checks if watch mode is activated via command line arguments
    this.watchMode = process.argv.includes('--watch');
    // Defines log function that only executes if verbose mode is active
    this.logVerbose = this.shouldVerboseLog ? console.log : () => { };
  }

  /**
   * Main method that executes the entire generation process
   */
  async run() {
    // Ensures that necessary directories exist
    await this.ensureDirectories();

    // If watch mode is activated, starts the observer
    if (this.watchMode) {
      await this.startWatchMode();
      return;
    }

    // Executes single generation
    await this.generateIcons();
  }

  /**
   * Starts watch mode using Node.js native fs.watch
   */
  async startWatchMode() {
    console.log('🔍 Watch mode activated. Watching changes in:', this.config.inputBaseDir);

    // Configures the watcher using native fs.watch
    try {
      const watcher = fs.watch(
        this.config.inputBaseDir,
        { recursive: true },
        (eventType, filename) => {
          // Filters only .svg files
          if (filename && filename.endsWith('.svg')) {
            console.log(`📝 File ${eventType}: ${filename}`);
            this.handleFileChange();
          }
        },
      );

      // Keeps the process running
      process.on('SIGINT', () => {
        console.log('\n👋 Closing watch mode...');
        watcher.close();
        process.exit(0);
      });

      console.log('✅ Watch mode started. Waiting for file changes... Press Ctrl+C to exit.');

      // Keeps the process alive
      process.stdin.resume();
    } catch (error) {
      console.error('❌ Error starting watcher:', error);
      process.exit(1);
    }
  }

  /**
   * Handles file changes with debounce
   */
  handleFileChange() {
    // Cancels previous timeout if it exists
    if (this.debounceTimeout) {
      clearTimeout(this.debounceTimeout);
    }

    // Sets new timeout to avoid multiple executions
    this.debounceTimeout = setTimeout(async () => {
      try {
        console.log('🔄 Regenerating icons...');
        await this.generateIcons();
        console.log('✅ Icons updated successfully!');
      } catch (error) {
        console.error('❌ Error regenerating icons:', error);
      }
    }, 300); // 300ms debounce
  }

  /**
   * Executes the icon generation process
   */
  async generateIcons() {
    // Processes each directory and collects information about files and libraries
    const { allFileNames, allLibraryNames } = await this.processDirectories([]);

    // If no icons were found, ends the process
    if (allFileNames.size === 0) {
      console.log('No icons found to process.');
      return;
    }

    // Generates TypeScript type definitions based on found icons
    await this.generateTypeDefinitions(allLibraryNames, allFileNames);
  }

  /**
   * Creates the necessary directories if they do not exist
   */
  async ensureDirectories() {
    await fsExtra.ensureDir(this.config.inputBaseDir); // Input directory for SVGs
    await fsExtra.ensureDir(this.config.iconComponentDir); // Component directory
  }

  /**
   * Gets a list of all directories inside the icons directory
   * @returns {string[]} Array with directory names sorted alphabetically
   */
  getDirectories() {
    // Searches for all directories (including subdirectories) in the base directory
    const dirs = glob.sync('**/', {
      cwd: this.config.inputBaseDir,
    });

    // Returns sorted alphabetically for consistency
    return dirs.sort((a, b) => a.localeCompare(b));
  }

  /**
   * Processes each found directory, generating files and collecting information
   * @param {string[]} directories - List of directories to process
   * @returns {Object} Object with Sets containing all file and library names
   */
  async processDirectories(directories) {
    // Sets to avoid duplicates
    const allFileNames = new Set(); // Names of all found icons
    const allLibraryNames = new Set(); // Names of all found libraries

    // Gets all SVG files from multiple directories
    const allFiles = this.getAllSvgFiles();

    // Processes each directory
    for (const [dirName, files] of Object.entries(allFiles)) {
      // If there are no SVG files, skip to next directory
      if (files.length === 0) {
        console.log(`No SVG files found in ${dirName}`);
        continue;
      }

      // Adds file and library names to the Sets
      this.addToSets(files, dirName, allFileNames, allLibraryNames);

      // Generates all necessary files for this directory
      await this.generateFilesForDirectory({ files, dir: dirName });
    }

    return { allFileNames, allLibraryNames };
  }

  /**
   * Gets a list of SVG files in a specific directory
   * @param {string} dir - Directory path relative to inputBaseDir
   * @returns {string[]} Array with SVG file names sorted
   */
  getSvgFilesInDirectory(dir) {
    return glob
      .sync(`*.svg`, {
        cwd: `${this.config.inputBaseDir}/${dir}`,
      })
      .sort((a, b) => a.localeCompare(b)); // Alphabetical sorting
  }

  /**
   * Gets all SVG files from multiple directories
   * @returns {Object} Object with directory names as keys and file arrays as values
   */
  getAllSvgFiles() {
    const allFiles = {};

    for (const iconDir of this.config.iconDirs) {
      const dirName = path.basename(iconDir);
      const files = glob
        .sync(`*.svg`, {
          cwd: iconDir,
        })
        .sort((a, b) => a.localeCompare(b));

      if (files.length > 0) {
        allFiles[dirName] = files;
      }
    }

    return allFiles;
  }

  /**
   * Adds file and library names to control Sets
   * @param {string[]} files - List of SVG files
   * @param {string} dir - Current directory
   * @param {Set} allFileNames - Set to store icon names
   * @param {Set} allLibraryNames - Set to store library names
   */
  addToSets(files, dir, allFileNames, allLibraryNames) {
    // Add each icon name (without extension) to the Set
    files.forEach((file) => allFileNames.add(this.getIconName(file)));
    // Add the library name based on directory
    allLibraryNames.add(this.getLibraryName(dir));
  }

  /**
   * Generates SVG sprite file for a specific directory
   * @param {Object} params - Object with files and dir
   */
  async generateFilesForDirectory({ files, dir }) {
    // Generates only SVG sprite (Storybook removed)
    await this.generateIconFile({ files, dir });
  }

  /**
   * Generates TypeScript type definitions file
   * @param {Set} allLibraryNames - Set with all library names
   * @param {Set} allFileNames - Set with all icon names
   */
  async generateTypeDefinitions(allLibraryNames, allFileNames) {
    // Converts Sets to sorted arrays
    const libraryNames = Array.from(allLibraryNames).sort((a, b) => a.localeCompare(b));
    const iconNames = Array.from(allFileNames).sort((a, b) => a.localeCompare(b));

    // Generates the content of the types file
    const content = this.createTypeDefinitionContent(libraryNames, iconNames);

    // Writes file only if there were changes
    const hasChanged = await this.writeIfChanged({
      filepath: this.config.constantsOutputPath,
      newContent: content,
    });

    // Verbose log of the path where it was saved
    this.logVerbose(
      `Type definitions saved at ${path.relative(this.config.cwd, this.config.constantsOutputPath)}`,
    );

    // Public log only if there were changes
    if (hasChanged) {
      console.log('Type definitions updated');
    }
  }

  /**
   * Creates the content of the TypeScript type definitions file
   * @param {string[]} libraryNames - Array with library names
   * @param {string[]} iconNames - Array with icon names
   * @returns {string} TypeScript file content
   */
  createTypeDefinitionContent(libraryNames, iconNames) {
    // Converts names to quoted strings for use in types
    const libraryTypes = libraryNames.map((name) => JSON.stringify(name));
    const iconTypes = iconNames.map((name) => JSON.stringify(name));

    // TypeScript types template
    return `// This file is automatically generated by npm run build:icons

export type LibraryName =
\t| ${libraryTypes.join('\n\t| ')}; // Union type with all libraries

export type IconName =
\t| ${iconTypes.join('\n\t| ')}; // Union type with all icons
`;
  }

  /**
   * Generates SVG sprite file for an icon library
   * @param {Object} params - Object with files and dir
   */
  async generateIconFile({ files, dir }) {
    const libraryName = this.getLibraryName(dir);
    // Path where the SVG sprite will be saved
    const libraryPath = path.join(this.config.svgOutputDir, `${libraryName}.svg`);

    // Checks if icons are already up to date
    if (await this.areIconsUpToDate(files, libraryPath)) {
      this.logVerbose(`Icons are already up to date for ${libraryName}`);
      return;
    }

    this.logVerbose(`Generating library for ${libraryPath}`);

    // Find the correct input directory for this library
    const svgsInputDir = this.config.iconDirs.find(iconDir =>
      path.basename(iconDir) === dir
    );

    if (!svgsInputDir) {
      console.error(`Directory not found for library: ${dir}`);
      return;
    }

    // Generates SVG sprite
    const hasChanged = await this.generateSvgSprite({
      files,
      svgsInputDir,
      svgFileOutputPath: libraryPath,
    });

    // Log each processed icon (verbose mode)
    this.logIconsProcessed(files);

    // Public log only if there were changes
    if (hasChanged) {
      this.logVerbose(`Saved at ${path.relative(this.config.cwd, libraryPath)}`);
      console.log(`${files.length} icons generated for ${libraryName}`);
    }
  }

  /**
   * Checks if icons are already up to date by comparing with existing files
   * @param {string[]} files - List of SVG files
   * @param {string} libraryPath - Sprite file path
   * @returns {boolean} True if up to date, false otherwise
   */
  async areIconsUpToDate(files, libraryPath) {
    try {
      // Reads both sprite and types file in parallel
      const [currentLibrary, currentTypes] = await Promise.all([
        fsExtra.readFile(libraryPath, 'utf8'),
        fsExtra.readFile(this.config.constantsOutputPath, 'utf8'),
      ]);

      // Gets icon names
      const iconNames = files.map((file) => this.getIconName(file));

      // Checks if all icons are present in the sprite
      const isLibraryUpdated = iconNames.every((name) => currentLibrary.includes(`id="${name}"`));

      // Checks if all icons are present in the types
      const areTypesUpdated = iconNames.every((name) => currentTypes.includes(`"${name}"`));

      // Returns true only if both are up to date
      return isLibraryUpdated && areTypesUpdated;
    } catch {
      // If there was an error reading files, consider as not updated
      return false;
    }
  }

  /**
   * Logs each processed icon (verbose mode)
   * @param {string[]} files - List of processed files
   */
  logIconsProcessed(files) {
    files.forEach((file) => {
      this.logVerbose('✅', file);
    });
  }

  /**
   * Generates an SVG sprite containing all icons as symbols
   * @param {Object} params - Object with sprite configurations
   * @returns {boolean} True if there were changes, false otherwise
   */
  async generateSvgSprite({ files, svgsInputDir, svgFileOutputPath }) {
    // Processes all SVG files in parallel, converting them to symbols
    const symbols = await Promise.all(
      files.map((file) => this.createSymbolFromSvg(file, svgsInputDir)),
    );

    // Creates complete sprite content
    const spriteContent = this.createSpriteContent(symbols);

    // Writes file only if there were changes
    return this.writeIfChanged({
      filepath: svgFileOutputPath,
      newContent: spriteContent,
    });
  }

  /**
   * Converts an individual SVG file into a symbol for use in the sprite
   * @param {string} file - SVG file name
   * @param {string} inputDir - Directory where the file is located
   * @returns {string} SVG symbol as string
   */
  async createSymbolFromSvg(file, inputDir) {
    // Full file path
    const filePath = path.join(inputDir, file);
    // Reads SVG file content
    const svgContent = await fsExtra.readFile(filePath, 'utf8');
    // Parses HTML/SVG
    const root = parse(svgContent);

    // Finds main SVG element
    const svg = root.querySelector('svg');
    if (!svg) {
      throw new Error(`SVG element not found in ${file}`);
    }

    // Transforms SVG into symbol
    this.transformSvgToSymbol(svg, file);

    // Returns as clean string
    return svg.toString().trim();
  }

  /**
   * Transforms an SVG element into a symbol, removing unnecessary attributes
   * @param {Object} svg - Parsed SVG element
   * @param {string} file - File name to generate the ID
   */
  transformSvgToSymbol(svg, file) {
    // Changes tag from 'svg' to 'symbol'
    svg.tagName = 'symbol';
    // Sets ID based on file name
    svg.setAttribute('id', this.getIconName(file));

    // List of attributes to remove from symbol
    const attributesToRemove = [
      'xmlns', // XML namespace not needed in symbols
      'xmlns:xlink', // XLink namespace not needed
      'version', // SVG version not needed
      'width', // Width will be controlled by usage
      'height', // Height will be controlled by usage
      'fill', // remove fill from <svg> tag
    ];

    // Removes each unnecessary attribute
    attributesToRemove.forEach((attr) => svg.removeAttribute(attr));

    svg.querySelectorAll('*').forEach((el) => {
      if (el.hasAttribute('fill')) {
        el.removeAttribute('fill');
      }
    });
  }

  /**
   * Creates the complete content of the SVG sprite file
   * @param {string[]} symbols - Array with all SVG symbols
   * @returns {string} Complete sprite content
   */
  createSpriteContent(symbols) {
    return [
      `<?xml version="1.0" encoding="UTF-8"?>`, // XML declaration
      `<!-- This file is automatically generated by npm run build:icons -->`, // Warning comment
      `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="0" height="0">`, // Invisible SVG container
      `<defs>`, // Semantic tag for reusable definitions
      ...symbols, // All generated symbols
      `</defs>`, // Closes definitions
      `</svg>`, // Closes SVG
      '', // Final line break
    ].join('\n');
  }

  /**
   * Writes a file only if the content has changed (optimization)
   * @param {Object} params - Object with filepath and newContent
   * @returns {boolean} True if there were changes and file was written
   */
  async writeIfChanged({ filepath, newContent }) {
    try {
      // Tries to read current file content
      const currentContent = await fsExtra.readFile(filepath, 'utf8');
      // If content is identical, do nothing
      if (currentContent === newContent) {
        return false;
      }
    } catch {
      // File does not exist, proceed with writing
    }

    // Writes new content
    await fsExtra.writeFile(filepath, newContent, 'utf8');
    // Formats file with Prettier
    await $`prettier --write ${filepath} --ignore-unknown`;

    return true; // Indicates there were changes
  }

  /**
   * Extracts icon name from file name
   * @param {string} file - File name with extension
   * @returns {string} Icon name without extension
   */
  getIconName(file) {
    // Removes .svg extension and gets only base name
    return path.basename(file.replace(/\.svg$/, ''));
  }

  /**
   * Generates library name based on directory path
   * @param {string} dir - Directory path
   * @returns {string} Library name
   */
  getLibraryName(dir) {
    // If it's root directory, use "default"
    if (dir === '.') return 'default';
    // Replaces slashes with hyphens to create valid name
    return dir.replaceAll('/', '-');
  }
}

/**
 * Main function that executes the entire process
 */
const main = async () => {
  try {
    // Creates generator instance
    const generator = new IconGenerator();
    // Executes complete process
    await generator.run();

    // If not in watch mode, displays success message and exits
    if (!generator.watchMode) {
      console.log('✅ Icon generation completed successfully!');
    }
  } catch (error) {
    // In case of error, displays message and exits with error code
    console.error('❌ Error during icon generation:', error);
    process.exit(1);
  }
};

// Executes main function
main();
