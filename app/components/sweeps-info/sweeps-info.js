import React, { Component } from 'react'
import SweepsModal from '../sweeps-modal/sweeps-modal'
import CSS from '../../css/sweeps.sass'
import logger from '../../lib/logger'
import PropTypes from 'prop-types'
import i18n from 'exm-i18n'

import { newlineToBr } from '../../lib/sweepsHelper'

/*
 * A generic dialog for showing various sweepstakes related information to the user.
 */
class SweepsInfo extends Component {
  componentDidMount() {
    if (this.props.autoCloseTime) {
      // automatically close the dialog after a small period if the user hasn't already
      this.autoCloseTimerId = setTimeout(() => {
        logger.debug('sweeps: closing SweepsInfo because timer expired')
        this.props.onConfirmClick()
      }, this.props.autoCloseTime)
    }
  }

  componentWillUnmount() {
    clearTimeout(this.autoCloseTimerId)
  }

  render() {
    logger.debug('sweeps: SweepsInfo.render()')
    
    return (
      <SweepsModal
        title={newlineToBr(this.props.title)}
      >
        <div className={CSS['princess-prizes']}>
          <div className={CSS['princess-prizes--content']}>
            <div className={`${CSS['princess-prizes--copy']} ${CSS.didntWinMessage}`}>
              {newlineToBr(this.props.text1)}
            </div>
            <div className={`${CSS['princess-prizes--copy']} ${CSS['princess-prizes--copy-light']}`}>
              {newlineToBr(this.props.text2)}
            </div>
            <div className={CSS['princess-prizes--spacer']}></div>
            <div className={CSS['princess-prizes--btn']} onClick={() => this.close()}>
              {this.props.buttonText || i18n.t('sweeps_exit')}
            </div>
          </div>
        </div>
      </SweepsModal>
    )
  }

  close() {
    clearTimeout(this.autoCloseTimerId)
    this.props.onConfirmClick && this.props.onConfirmClick()
  }
}

SweepsInfo.propTypes = {
  title: PropTypes.string.isRequired,
  text1: PropTypes.string,
  text2: PropTypes.string,
  onConfirmClick: PropTypes.func.isRequired,
  autoCloseTime: PropTypes.number
}

SweepsInfo.defaultProps = {
  text1: '',
  text2: '',
  autoCloseTime: undefined
}

export default SweepsInfo
