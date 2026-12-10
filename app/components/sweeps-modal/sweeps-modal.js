import React from 'react'
import CSS from './sweeps-modal.sass'

import Background from '../background/background.component'
import { Welcome } from '../lockscreen-instructions/lockscreen-instructions'

const SweepsModal = ({ children, title }) => {
  return (
    <div className={CSS['sweeps-modal']}>
      <Background hideCabinOccupants showPrizesLogo hideStatusContainer isSweepsModal>
        { title ? <Welcome>{title}</Welcome> : null }
        {children}
      </Background>
    </div>
  )
}

export default SweepsModal
