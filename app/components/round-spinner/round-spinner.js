import React from 'react'
import PropTypes from 'prop-types'

import { PICTURE_SIZES } from '../../lib/constants'

import CSS from './round-spinner.sass'
import placeholder from '../../img/default.png'

const RoundSpinner = ({ size }) => {
  return (
    <div className={ `${ CSS.container } ${ CSS[size] }` }>
      <div className={ `${ CSS.loader } ${ CSS[size] }` } />
      <div className={ `${ CSS.placeholder } ${ CSS[size] }` }>
        <img src={ placeholder } alt="" />
      </div>
    </div>
  )
}

RoundSpinner.defaultProps = {
  size: PICTURE_SIZES.SMALL,
}

RoundSpinner.propTypes = {
  size: PropTypes.string,
}

export default RoundSpinner
