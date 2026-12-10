import React, { Component } from 'react'
import CSS from '../../css/sweeps.sass'
import sparklesLoading from '../../img/3-sparkles-loading.svg'
import sparklesImage from '../../img/3-sparkles-message.svg'
import PropTypes from 'prop-types'

import { newlineToBr } from '../../lib/sweepsHelper'

/*
 * A sweepstakes button with some text (e.g. Casino Closed). The styling is determined by the type prop.
 */
class SweepsStatusButton extends Component {
  onClick = () => this.props.onClick && this.props.onClick()
  render() {
    const { gameState } = this.props;
    return (
      <div className={CSS.sweepsBtnAndLoading}>
        <img className={CSS.sparklesImage} src={sparklesImage} />
        {gameState === 'BUSY' ? null/*(
          <div className={`${CSS.sweepsLoading}`}>
            <img className={CSS.sweepsLoadingImg} src={sparklesLoading} />
          </div>
        )*/ : (
          <div
            className={`${CSS.sweepsBtn} ${CSS[gameState]}`}
            onClick={this.onClick}
          >
            <div className={CSS.sweepsBtnText}>
              {newlineToBr(this.props.text)}
            </div>
          </div>
        )}
      </div>
    )
  }
}

SweepsStatusButton.propTypes = {
  gameState: PropTypes.string.isRequired,
  text: PropTypes.string,
  onClick: PropTypes.func
}

SweepsStatusButton.defaultProps = {
  text: ''
}

export default SweepsStatusButton
