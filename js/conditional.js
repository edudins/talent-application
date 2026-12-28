// Shows the questions that depend on an earlier answer. What is hidden keeps its value
// in case the applicant changes their mind, but rules.js does not check it.
import { PLATFORMS } from './options.js';

export function watchConditions(form) {
  const update = () => {
    const data = new FormData(form);
    const chosen = data.getAll('platforms');
    for (const platform of PLATFORMS) {
      document.getElementById(`${platform}-fields`).hidden = !chosen.includes(platform);
    }

    // The main platform is asked only when there is more than one to pick from.
    document.getElementById('mainPlatform').hidden = chosen.length < 2;
    for (const radio of form.querySelectorAll('input[name="mainPlatform"]')) {
      const offered = chosen.includes(radio.value);
      radio.closest('label').hidden = !offered;
      if (!offered) radio.checked = false;
    }

    document.getElementById('agency-fields').hidden = data.get('represented') !== 'yes';
  };
  form.addEventListener('change', update);
  update();
}
