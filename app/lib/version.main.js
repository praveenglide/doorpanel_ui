const path = require('path')
const fs = require('fs')
const { app } = require('electron')

module.exports.getVersion = () => {
  //App usually seats at ocean-door-panel-linux-armv7l/resources/app/app
  //App usually seats at ocean-door-panel-linux-arm64/resources/app/app
  // todo: __dirname gets depreciated
  const file = path.join(__dirname, '..', '..', '..', '..', 'timestamp.txt')
  try {
    const version = fs.readFileSync(file, { encoding: 'utf8' })
    return version
  } catch (e) {
    return `Could not find file timestamp.txt at: ${file}`
  }
}
module.exports.shouldPrintVersion = (args) => {
  if (!args.version) {
    return
  }
  console.log(`\n${this.getVersion()}\n`)
  app.exit()
}