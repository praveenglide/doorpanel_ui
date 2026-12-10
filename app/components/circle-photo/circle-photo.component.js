import React, { Component } from 'react'
import PropTypes from 'prop-types'
import { connect } from 'react-redux'

import { PICTURE_SIZES } from '../../lib/constants'
import logger from '../../lib/logger'

import defaultLocal from '../../img/default.png'
import glowImg from '../../img/3-guest-glow.svg'

import CSS from './circle-photo.style.sass'

const preloadImage = (src, onLoad, onError) => {
  if (!src) return
  logger.debug(`circle-photo preloadImage ${src}`);
  fetch(src).then(onLoad).catch(onError)
  /*
  const photo = new Image()
  photo.onload = onLoad // photo should become garbage after onload https://stackoverflow.com/a/25567828/2077884
  photo.onerror = onError
  photo.src = src
  */
}

export const GlowContainer = ({ children, size = PICTURE_SIZES.EXTRA_LARGE }) => (
  <div className={`${CSS.photo} ${size && CSS[size]}`}>
    <img className={CSS.glowImg} src={glowImg} />
    {children}
  </div>
)

class CirclePhoto extends Component {
  constructor(props) {
    super(props)
    // prevents setState error when CirclePhoto is unmounted and preloadImage is
    // still running
    this.mounted = null
  }
  state = {
    placeholderLoaded: false,
    photoLoaded: false,
  }

  componentDidMount() {
    this.preloadPlaceholder()
    this.preloadPhoto()
    this.mounted = true
  }
  componentWillUnmount() {
    this.mounted = false
  }
  componentDidUpdate(prevProps) {
    if (prevProps.photo !== this.props.photo) {
      this.setState({ photoLoaded: false })
      this.preloadPhoto();
    }
  }
  onLoad = () => {
    this.mounted && this.setState({ photoLoaded: true });
    this.props.onImageLoad && this.props.onImageLoad(true);
  }
  onError = () => {
    this.mounted && this.setState({ photoLoaded: false });
    this.props.onImageLoad && this.props.onImageLoad(false);
  }

  preloadPhoto() {
    console.log(this.props.photo)
    if (!this.props.photo) this.props.onImageLoad && this.props.onImageLoad(false);
    preloadImage(
      this.props.photo,
      this.onLoad,
      this.onError,
    )
  }

  preloadPlaceholder() {
    preloadImage(
      this.props.default_img,
      () => this.mounted && this.setState({ placeholderLoaded: true }),
      () => this.mounted && this.setState({ placeholderLoaded: false })
    )
  }

  render() {
    const { size, showLevelBadge, photo, defaultPhoto, levelBadge } = this.props
    const { photoLoaded, placeholderLoaded } = this.state;
    const imgSrc = (
      (photoLoaded && photo) ||
      (placeholderLoaded && defaultPhoto) ||
      defaultLocal
    )

    return (
      <div className={`${CSS.photo} ${size && CSS[size]}`}>
        <img className={CSS.glowImg} src={glowImg} />
        <div className={`${CSS.photoImgContainer} ${size && CSS[size]}`}>
          <img
            className={CSS.photoImg}
            src={imgSrc}
          />
        </div>
        { showLevelBadge && levelBadge && <div className={ `${ CSS.levelBadge } ${ CSS[levelBadge] }` } /> }
      </div>
    )
  }
}

CirclePhoto.defaultProps = {
  size: PICTURE_SIZES.SMALL,
  photo: '',
  defaultPhoto: '',
  children: null,
  showLevelBadge: false,
  levelBadge: 'blue',
}

CirclePhoto.propTypes = {
  size: PropTypes.string,
  photo: PropTypes.string,
  defaultPhoto: PropTypes.string,
  children: PropTypes.node,
  showLevelBadge: PropTypes.bool,
  levelBadge: PropTypes.string,
}

export default connect((state) => ({
  default_img: state.manifest.imageUrls.default_img,
}))(CirclePhoto)
