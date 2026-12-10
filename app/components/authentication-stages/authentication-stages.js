import React from 'react'
import PropTypes from 'prop-types'

import i18n from 'exm-i18n'

import { AUTHENTICATION_STAGES } from '../../lib/constants'

import CSS from './authentication-stages.sass'

import { PrincessLogo, Welcome } from '../lockscreen-instructions/lockscreen-instructions'

const AuthenticationStages = ({ stage }) => {
  const authenticationStarted = () => {
    return (
      <div className={ CSS.container }>
        <Welcome />
        <PrincessLogo />
      </div>
    )
  }

  const accessGranted = () => {
    return (
      <div className={ CSS.container }>
        <Welcome>
          {i18n.t('door_unlocked')}
        </Welcome>
        <PrincessLogo />
      </div>
    )
  }

  switch (stage) {
    case AUTHENTICATION_STAGES.STARTED:
      return authenticationStarted()
    case AUTHENTICATION_STAGES.GRANTED:
      return accessGranted()
    default:
      return null
  }
}

AuthenticationStages.propTypes = {
  name: PropTypes.string,
  stage: PropTypes.string,
}

AuthenticationStages.defaultProps = {
  name: '',
  stage: AUTHENTICATION_STAGES.STARTED,
}

export default AuthenticationStages
