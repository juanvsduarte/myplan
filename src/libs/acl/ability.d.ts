declare module '@/libs/acl/ability' {
  type AbilityRule = Record<string, unknown>;

  interface AbilityManager {
    update(newRules: AbilityRule[] | null | undefined): void;
    getRules(): AbilityRule[];
  }

  const ability: AbilityManager;
  export default ability;
}
