import fs from 'fs-extra';
import tar from 'tar';

function pad(num, size) {
    let s = num + '';
    while (s.length < size) s = '0' + s;
    return s;
}

function onError(err) { console.error('An error occurred:', err); }
function onEnd() { console.log('Package task complete!'); }

// Get app version from script arguments or package.json
function version() {
  // The version number can be passed as an argument as in: npm run package 2.0.10
  const argVersion = process.argv[2];
  const packageVersion = process.env.npm_package_version;

  return argVersion || packageVersion || 'unknown';
}

function architecture() {
  // The version number can be passed as an argument as in: npm run package 2.0.10
  const architecture = process.argv[3];

  return architecture || '';
}

// Generate contents of timestamp.txt file
function timestamp() {
    let now = new Date();
    let output = `Timestamp: ${pad(now.getMonth() + 1, 2)}/${pad(now.getDate(), 2)}/${now.getFullYear()} ${now.getHours()}:${pad(now.getMinutes(), 2)}\n`;
    output += `Branch Name: doorpanel-${architecture()}/${version()}\n`; // this is used in xiaccess verson
    output += `Build Number: ${process.env.BUILDNUMBER}\n`; // this is used in xiaccess version
    output += `Build Key: ${process.env.BUILDNUMBER}\n`;
    output += `Revision Number: ${process.env.CHANGELIST}\n`;
    output += `Version: doorpanel:${process.env.BRANCH}-${architecture()}/${version()}.${process.env.BUILDNUMBER}\n`;
    return output;
}

// Write timestamp.txt file
fs.writeFileSync('./build/timestamp.txt', timestamp());

let buildNumber = process.env.BUILDNUMBER || new Date().getTime();
let branchName = (process.env.BRANCH) ? process.env.BRANCH.replace('/', '-') : 'local';
// Copy dist files to pkg dir
let packageName = `${branchName}.${version()}.${buildNumber}.${architecture()}`;
let buildPath = `./pkg/${packageName}`;

// Command to copy with tar package
// "env GZIP=-9 tar -czf pkg/doorpanel${process.env.BUILDNUMBER}.tar.gz build",
tar.c({
    gzip: { level: 9 },  // valid zlib options object — 'GZIP=-9' string was silently ignored before
    file: buildPath + '.tar.gz'
  },
  ['./build']
).then(_ => {  })
