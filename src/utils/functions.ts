/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * @fileoverview Utility functions for system-wide operations including development logging
 * @version 1.0.0
 * @author Dashboard Team
 */

/**
 * Logs an error message to the console only in development environment.
 * In production, this function does nothing to avoid console pollution.
 *
 * @param {string} message - The error message to log
 * @returns {void}
 *
 * @example
 * ```typescript
 * import sysFunctions from '@/utils/functions';
 *
 * // This will only log in development
 * sysFunctions.devLogError('Something went wrong!');
 * ```
 *
 */
const devLogError = (message: string, ...optionalParams: any[]): void => {
  if (process.env.NODE_ENV !== 'development') {
    return;
  }

  console.error(`${message}`, ...optionalParams);
};

/**
 * Logs a warning message to the console only in development environment.
 * In production, this function does nothing to improve performance.
 *
 * @param {string} message - The warning message to log
 * @returns {void}
 *
 * @example
 * ```typescript
 * import sysFunctions from '@/utils/functions';
 *
 * // This will only log in development
 * sysFunctions.devLogWarn('This behavior is deprecated');
 * ```
 *
 */
const devLogWarn = (message: string, ...optionalParams: any[]): void => {
  if (process.env.NODE_ENV !== 'development') {
    return;
  }

  console.warn(`${message}`, ...optionalParams);
};

/**
 * Logs an informational message to the console only in development environment.
 * In production, this function does nothing to improve performance.
 *
 * @param {string} message - The informational message to log
 * @returns {void}
 *
 * @example
 * ```typescript
 * import sysFunctions from '@/utils/functions';
 *
 * // This will only log in development
 * sysFunctions.devLog('Component mounted');
 * ```
 *
 */
const devLog = (message: string, ...optionalParams: any[]): void => {
  if (process.env.NODE_ENV !== 'development') {
    return;
  }

  console.log(`${message}`, ...optionalParams);
};

/**
 * Executes a function when the browser is idle, using requestIdleCallback if available,
 * or setTimeout as a fallback.
 *
 * @param {() => void} callback - Function to be executed when the browser is idle.
 * @returns {void}
 *
 * @example
 * sysFunctions.executeWithIdleCallback(() => {
 *   // Code to be executed when idle
 * });
 */
const executeWithIdleCallback = (callback: () => void) => {
  if (typeof requestIdleCallback !== 'undefined') {
    requestIdleCallback(callback);
    return;
  }
  setTimeout(callback, 0);
};

/**
 * Executes a function on the next animation frame, using requestAnimationFrame if available,
 * or setTimeout as a fallback.
 *
 * @param {() => void} callback - Function to be executed on the next animation frame.
 * @returns {void}
 *
 * @example
 * sysFunctions.executeWithAnimationFrame(() => {
 *   // Code to be executed on the next repaint
 * });
 */
const executeWithAnimationFrame = (callback: () => void) => {
  if (typeof requestAnimationFrame !== 'undefined') {
    requestAnimationFrame(callback);
    return;
  }
  setTimeout(callback, 0);
};

/**
 * Extracts the pathname from a given URL string. If the URL is invalid, returns the original string.
 *
 * @param {string} url - The URL string to extract the pathname from.
 * @returns {string} The pathname of the URL, or the original string if invalid.
 *
 * @example
 * getUrlPath('https://example.com/path/to/page?query=1'); // returns '/path/to/page'
 * getUrlPath('not-a-valid-url'); // returns 'not-a-valid-url'
 */
const getUrlPath = (url: string) => {
  try {
    const urlObj = new URL(url);
    return urlObj.pathname;
  } catch {
    // If the URL is not valid, return the original string
    return url;
  }
};

/**
 * Frozen object containing system utilities for logging and callback scheduling.
 * This object is immutable to prevent accidental modifications.
 *
 * @namespace sysFunctions
 * @readonly
 *
 * @property {Function} devLogError - Logs error messages only in development environment.
 * @property {Function} devLogWarn - Logs warning messages only in development environment.
 * @property {Function} devLog - Logs informational messages only in development environment.
 * @property {Function} executeWithIdleCallback - Executes a function when the browser is idle.
 * @property {Function} executeWithAnimationFrame - Executes a function on the next animation frame.
 *
 * @example
 * import sysFunctions from '@/utils/functions';
 *
 * sysFunctions.devLogError('Error message');
 * sysFunctions.devLogWarn('Warning message');
 * sysFunctions.devLog('Informational message');
 * sysFunctions.executeWithIdleCallback(() => { /* ... *\/ });
 * sysFunctions.executeWithAnimationFrame(() => { /* ... *\/ });
 */
/**
 * Frozen object containing system utilities for logging and callback scheduling.
 * This object is immutable to prevent accidental modifications.
 *
 * @namespace sysFunctions
 * @readonly
 *
 * @property {Function} devLogError - Logs error messages only in development environment.
 * @property {Function} devLogWarn - Logs warning messages only in development environment.
 * @property {Function} devLog - Logs informational messages only in development environment.
 * @property {Function} executeWithIdleCallback - Executes a function when the browser is idle.
 * @property {Function} executeWithAnimationFrame - Executes a function on the next animation frame.
 * @property {Function} getUrlPath - Extracts the pathname from a given URL string. If the URL is invalid, returns the original string.
 *
 * @example
 * import sysFunctions from '@/utils/functions';
 *
 * sysFunctions.devLogError('Error message');
 * sysFunctions.devLogWarn('Warning message');
 * sysFunctions.devLog('Informational message');
 * sysFunctions.executeWithIdleCallback(() => { /* ... *\/ });
 * sysFunctions.executeWithAnimationFrame(() => { /* ... *\/ });
 * sysFunctions.getUrlPath('https://example.com/path');
 */
const sysFunctions = Object.freeze({
  devLogError,
  devLogWarn,
  devLog,
  executeWithIdleCallback,
  executeWithAnimationFrame,
  getUrlPath,
});

export default sysFunctions;
