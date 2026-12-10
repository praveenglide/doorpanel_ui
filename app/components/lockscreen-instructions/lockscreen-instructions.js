import React from 'react'
import i18n from 'exm-i18n'
import { connect } from 'react-redux'
import { getNamesFromDetectedMedallions } from '../../lib/credentialsHelper'
import logger from '../../lib/logger'
import { selectIsSanctuaryCabin } from '../../actions/manifest.actions'

import CSS from './lockscreen-instructions.sass'

import PrincessLogoImg from '../../img/princess-logo-2.svg'

export const BasePrincessLogo = ({ imageUrl }) => {
  const handleImageError = (event) => {
    logger.debug(`princessLogoImg failed to load: ${event} ${event?.target?.src}`);
  };

  return (
    <div className={CSS.princessLogo}>
      <img
        className={CSS.princessLogoImg}
        src={imageUrl}
        onError={handleImageError} />
    </div>
  )
}
export const PrincessLogo = connect((state) => {
  let logoKey = `center_logo`;
  if (selectIsSanctuaryCabin(state)) {
    logoKey = `center_logo_sanctuary`;
  }
  const imageUrl = state.manifest.imageUrls[logoKey] || PrincessLogoImg;
  return {
    imageUrl,
  }
})(BasePrincessLogo)
const WelcomeNames = ({ children, guestNames }) => (
  <div className={ CSS.greetings }>
    { children || i18n.t('welcome_name', { guestNames })}
  </div>
)

export const Welcome = connect((state) => {
  const guestNames = getNamesFromDetectedMedallions(state.credentials, state.session.medallions)
  //console.log(name, state.credentials, state.session.medallions)
  return {
    guestNames,
  }
})(WelcomeNames)

export const LockscreenInstructions = () => {
  return (
    <div className={ CSS.container }>
      <Welcome />
      <PrincessLogo />
    </div>
  )
}

export default LockscreenInstructions