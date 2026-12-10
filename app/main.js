// todo: eventually upgrade all packages to use at least exm-helpers@2.2.1
if (global) {
  global.window = global.window || {};
  global.window.location = global.window.location || {
    origin: '',
    search: '',
  };
}
//require('@babel/register')
require('./init')