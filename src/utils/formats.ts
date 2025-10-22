/**
 * Combines default props with user-provided props.
 * User props will override default props when keys overlap.
 *
 * @template T - Type of the props
 * @param {Object} params - Function parameters
 * @param {Partial<T>} params.defaultProps - Default props (required)
 * @param {Partial<T>} [params.props] - User props (optional)
 * @returns {T} The merged props object
 *
 * @throws {Error} If defaultProps is not provided
 *
 * @example
 * ```typescript
 * const result = combineProps({
 *   defaultProps: { name: 'default', size: 16 },
 *   props: { size: 24 }
 * });
 * // result: { name: 'default', size: 24 }
 * ```
 */
const combineProps = <T>(params: { defaultProps: Partial<T>; props?: Partial<T> }): T => {
  if (!params || !params.defaultProps) {
    throw new Error('Invalid parameters provided to combineProps');
  }

  return {
    ...params.defaultProps,
    ...(params.props || {}),
  } as T;
};

/**
 * Utility object for system-wide formatting and prop manipulation.
 *
 * @namespace sysFormats
 * @property {Function} combineProps - Function to merge default and user props
 */
const sysFormats = Object.freeze({
  combineProps,
});

export default sysFormats;
