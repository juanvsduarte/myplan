import { initialAbility } from './config';

class AbilityManager {
  constructor(initialRules = []) {
    this.rules = Array.isArray(initialRules) ? initialRules : [];
  }

  update(nextRules) {
    this.rules = Array.isArray(nextRules) ? nextRules : [];
  }

  getRules() {
    return this.rules;
  }
}

const userData = JSON.parse(localStorage.getItem('userData') ?? 'null');
const existingAbility = userData ? userData.ability : null;

const ability = new AbilityManager(existingAbility || initialAbility);

export default ability;
