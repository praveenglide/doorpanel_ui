import React, { Component } from 'react'
import PropTypes from 'prop-types'
import get from 'lodash/get'
import { connect } from 'react-redux'
import config from 'exm-config'
import { PICTURE_SIZES, RFID_CARD_DEVICE } from '../../lib/constants'

import CirclePhoto from '../circle-photo/circle-photo.component'
import RoundSpinner from '../round-spinner/round-spinner'

import CSS from './authenticated-guest.sass'

class AuthenticatedGuest extends Component {
  getPictureSize() {
    switch (this.props.numberOfGuests) {
      case 1:
        return PICTURE_SIZES.EXTRA_LARGE
      case 2:
        return PICTURE_SIZES.LARGE
      default:
        return PICTURE_SIZES.SMALL
    }
  }
  render() {
    const size = this.getPictureSize()
    const { title, firstName, lastName, showLevelBadge, shouldDisplayName, levelBadge, photo, onImageLoad } = this.props
    const nameWithTitle = (title && firstName) ? `${ title }. ${ firstName }` : firstName
    if ( !this.props.isReady) {
      return <RoundSpinner size={ size } />
    }
    return (
      <div className={CSS.container}>
        <CirclePhoto
          className={ CSS.image }
          size={ size }
          photo={ photo }
          showLevelBadge={showLevelBadge}
          levelBadge={levelBadge}
          onImageLoad={onImageLoad}
        />
        { shouldDisplayName && <p className={ `${ CSS.name } ${ CSS[size] }` }>{ nameWithTitle }</p> }
        { shouldDisplayName && <p className={ `${ CSS.lastName } ${ CSS[size] }` }>{ lastName }</p> }
      </div>
    )
  }
}

AuthenticatedGuest.defaultProps = {
  guest: {},
  numberOfGuests: 0,
  shouldDisplayName: false,
  showLevelBadge: false,
}

AuthenticatedGuest.propTypes = {
  guest: PropTypes.object.isRequired,
  numberOfGuests: PropTypes.number.isRequired,
  shouldDisplayName: PropTypes.bool,
  showLevelBadge: PropTypes.bool,
}

export default connect((state, ownProps) => {
  const originalProfileImage = get(ownProps, 'guest.information["profile-image"]', ''); // resize(config.xosHost, get(ownProps, 'guest.information["profile-image"]', ''))
  const profileImage = config.enableSecurityPhotoDisplay ? `${originalProfileImage}`.replace('/profile', '/security') : originalProfileImage;

  return {
    firstName: get(ownProps, 'guest.information["first-name"]', '').toLowerCase(),
    lastName: get(ownProps, 'guest.information["last-name"]', '').toLowerCase(),
    title: get(ownProps, 'guest.information["title"]', '').toLowerCase(),
    levelBadge: get(ownProps, 'guest.information["loyalty-details"][0]["loyalty-level"]', 'blue').toLowerCase(),
    photo: profileImage,
    isReady: !!get(ownProps, 'guest.information', false),
  }
})(AuthenticatedGuest)
