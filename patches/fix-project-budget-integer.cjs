'use strict';
const fs = require('fs');
const path = require('path');
const file = path.join(process.cwd(), 'js/views/projects.js');
let source = fs.readFileSync(file, 'utf8');
const oldMin = "budget.min='0.01';budget.step='1';";
const newMin = "budget.min='0';budget.step='1';";
if (!source.includes(oldMin) && !source.includes(newMin)) throw new Error('Expected project budget minimum/step configuration was not found.');
source = source.replace(oldMin, newMin);
const oldValidation = "if(!name.value.trim()||!Number.isFinite(b)||b<=0){toast('Enter a project name and an approved budget greater than zero.','error');return;}";
const newValidation = "if(!name.value.trim()||!Number.isFinite(b)||b<=0||!Number.isInteger(b)){toast('Enter a project name and an approved budget as a whole DJF amount (no decimals).','error');return;}";
if (!source.includes(newValidation)) {
  if (!source.includes(oldValidation)) throw new Error('Expected project save validation was not found.');
  source = source.replace(oldValidation, newValidation);
}
fs.writeFileSync(file, source, 'utf8');
const packageFile = path.join(process.cwd(), 'package.json');
const pkg = JSON.parse(fs.readFileSync(packageFile, 'utf8'));
pkg.version = '1.1.14';
fs.writeFileSync(packageFile, JSON.stringify(pkg, null, 2) + '\n', 'utf8');
console.log('Project budget accepts whole DJF amounts only; version 1.1.14.');
