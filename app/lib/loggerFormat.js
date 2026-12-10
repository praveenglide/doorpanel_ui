/*
Copyright notice:

Xevo Application Library
Copyright © 2017 Xevo Inc.
Patents Pending
All rights reserved.
This file contains confidential and proprietary information of Xevo Inc.
Unauthorized reproduction or distribution of this document is strictly prohibited.
Xevo Inc.
Website: www.xevo.com
Email: info@xevo.com
*/

function cleanMessage(message, format = 'plain') {
  const delimiter = format === 'html' ? '<br />' : '\n'

  return (message || '').replace(/\\n/g, delimiter).replace(/\\t/g, '').replace(/\\/g, '')
}


module.exports = {
  cleanMessage,
}
