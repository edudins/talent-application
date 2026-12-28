// All error messages, so that other languages can be added in one place.
export const ERRORS = Object.freeze({
  required: 'Enter {what}',
  choose: 'Choose {what}',
  characters: 'Remove the hidden or control characters',
  tooShort: 'Make {name} at least {min} characters',
  tooLong: 'Keep {name} to {max} characters or fewer',
  nameCharacters: 'Use only letters, spaces, apostrophes, hyphens, commas and full stops',
  cityCharacters: 'Enter a city using letters, numbers, spaces and . , - ’ ( ) /',
  dateIncomplete: 'Enter the day, month and year as numbers, with a 4-digit year',
  dateInvalid: 'Enter a date that exists',
  dateFuture: 'Date of birth must be in the past',
  dateTooOld: 'Check the year you were born',
  underAge: 'You must be 18 or over to apply',
  endPast: 'The end date must be this month or later',
  endTooFar: 'Check the year the contract ends',
  endInvalid: 'Enter the month and year the contract ends, for example 6 2027',
  emailFormat: 'Enter an email address like name@example.com',
  phoneFormat: 'Include the country code, for example +371 2000 0000',
  handleFormat: 'Enter your {platform} username or profile link',
  numberFormat: 'Enter {what} as a whole number, for example 12500',
  numberTooBig: 'Enter {what} as a number up to 1,000,000,000',
  tooMany: 'Choose no more than {max}',
  notAnOption: 'Choose one of the options',
  consent: 'Tick the box to {what}',
  urlFormat: 'Enter {what} as a full link, for example https://example.com/video',
  urlInsecure: 'Start {what} with https://',
  tooManyLinks: 'Add no more than {max} links',
  photoUnreadable: 'This file could not be opened as an image. Choose another',
  photoBusy: 'Wait for the photo to finish loading',
  photoType: 'Choose a JPG, PNG or WebP image',
  photoEmpty: 'The file is empty. Choose another',
  photoTooBig: 'Choose a file of 5 MB or less',
  photoDimensions: 'Choose an image from 400 to 8000 pixels on each side, up to 40 megapixels',
});

export function errorText({ error, params = {} }) {
  return ERRORS[error].replace(/\{(\w+)\}/g, (_, key) => String(params[key]));
}
