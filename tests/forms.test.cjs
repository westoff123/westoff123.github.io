// Static checks for form delivery wiring. Does not call any live endpoint.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const WEB3FORMS_ENDPOINT = "https://api.web3forms.com/submit";
const WEB3FORMS_ACCESS_KEY = "e531b341-774b-4875-8782-b4ed8ea9bdeb";

function read(rel) {
  return fs.readFileSync(path.join(__dirname, "..", rel), "utf8");
}

function assertUsesWeb3Forms(html, extras = {}) {
  assert.match(html, new RegExp(WEB3FORMS_ENDPOINT.replace(/\./g, "\\.")));
  assert.match(html, new RegExp(WEB3FORMS_ACCESS_KEY));
  assert.match(html, /"Content-Type":\s*"application\/json"/);
  assert.match(html, /Accept:\s*"application\/json"/);
  assert.match(html, /botcheck/);
  assert.match(html, /success === true/);
  assert.match(html, /erenyart@gmail\.com/);
  assert.match(html, /"mailto:"\s*\+/);
  assert.match(html, /Or email it to Easton/);
  assert.doesNotMatch(html, /formsubmit/i);
  assert.doesNotMatch(html, /yourRandomHash/);
  assert.doesNotMatch(html, /FORMSUBMIT/);
  assert.doesNotMatch(html, /_template|_captcha|_honey|_replyto|_subject/);
  if (extras.fromName) assert.match(html, new RegExp(`from_name:\\s*"${extras.fromName}"`));
  if (extras.subject) assert.match(html, new RegExp(`(?:subject|FEEDBACK_SUBJECT|REQUEST_SUBJECT).*"${extras.subject}"`));
}

test("playtest feedback posts to Web3Forms with the public access key", () => {
  const html = read("gladiator/feedback.html");
  assertUsesWeb3Forms(html, {
    fromName: "Rome Wants Blood Playtest",
    subject: "Rome Wants Blood Playtest Feedback"
  });
  assert.match(html, /name="botcheck"/);
  assert.doesNotMatch(html, /FormSubmit still needs this form activated/);
});

test("christmas request form posts to Web3Forms with the public access key", () => {
  const html = read("christmas.html");
  assertUsesWeb3Forms(html, {
    fromName: "Easton's Christmas List",
    subject: "New request from Easton's website"
  });
  assert.match(html, /endpoint:\s*WEB3FORMS_ENDPOINT/);
  assert.match(html, /payload\.replyto\s*=\s*email/);
  assert.doesNotMatch(html, /FormSubmit still needs this form activated/);
});

test("repo has no remaining formsubmit.co endpoints", () => {
  const roots = ["gladiator/feedback.html", "christmas.html", "index.html", "comic.html"];
  for (const rel of roots) {
    const html = read(rel);
    assert.doesNotMatch(html, /formsubmit\.co/i);
  }
});
