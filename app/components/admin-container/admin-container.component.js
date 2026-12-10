import React, { Component } from 'react'
import { connect } from 'react-redux'
import { bindActionCreators } from 'redux'

import config from 'exm-config'

import * as adminActions from '../../actions/admin.actions'
import logger from '../../lib/logger'
import { OPTION_DEFINITIONS } from '../../lib/constants'
import { cleanMessage } from '../../lib/loggerFormat'

import CSS from './admin-container.style.sass'

const LEVEL_STYLES = {
  'FATAL': CSS.error,
  'ERROR': CSS.error,
  'WARN': CSS.warn,
  'INFO': CSS.info,
}
const LINE_SPACING = 2

const TOP_LEFT = CSS.topLeft
const TOP_RIGHT = CSS.topRight
const BOTTOM_LEFT = CSS.bottomLeft
const BOTTOM_RIGHT = CSS.bottomRight
const TOUCH_PATTERN = [TOP_LEFT, TOP_LEFT, TOP_LEFT, TOP_LEFT, TOP_LEFT, TOP_RIGHT, TOP_LEFT, TOP_RIGHT]

class AdminContainer extends Component {
  constructor(props) {
    super(props)

    this.index = 0

    this.clickHandler = this.clickHandler.bind(this)
    this.goUp = this.goUp.bind(this)
    this.goDown = this.goDown.bind(this)

    this.state = {
      showLogs: config.showOnScreenLogging,
      showConfig: false,
    }
  }

  clickHandler(e) {
    // don't allow showing the admin panel unless it's explicitly enabled in run-ui.conf to satisfy security requirements
    // (no logs or admin panels was a requiremment in some email that I received a while back)
    if (!config.showOnScreenLogging) return
    if (!e.target.classList.contains(CSS.area)) {
      return
    }
    console.log(`admin-container clickHandler: ${e.target.classList.item(1)}`)
    if (e.target.classList.item(1) !== TOUCH_PATTERN[this.index]) {
      this.index = 0
      return
    }

    ++this.index

    if (this.index === TOUCH_PATTERN.length) {
      this.index = 0

      if (this.props.admin.adminMode) {
        this.props.actions.adminActions.disableAdminMode()
      } else {
        this.props.actions.adminActions.enableAdminMode()
      }
    }
  }

  logs() {
    if (!this.props.admin.adminMode || !this.state.showLogs) {
      return null
    }

    const messages = [...this.props.admin.logs]

    return (
      <div className={CSS.logInnerOverlay} ref={(content) => { this.content = content }}>
        {messages.reverse().map((msg, i) => {
          const message = cleanMessage(msg, 'html')

          return (
            <div key={i} className={CSS.info} dangerouslySetInnerHTML={{ __html: message }} />
          )
        })}
      </div>
    )
  }

  goUp() {
    if (!this.content) {
      return
    }

    this.content.scrollTop = this.content.scrollTop - 100
  }

  goDown() {
    if (!this.content) {
      return
    }

    this.content.scrollTop = this.content.scrollTop + 100
  }

  adminButtons() {
    if (!this.props.admin.adminMode) {
      return null
    }

    const button = (label, selected, onClick) => (
      <div className={`${CSS.button} ${selected ? CSS.selected : ''}`} onClick={onClick}>{label}</div>
    )

    return (
      <div className={CSS.adminInnerOverlay}>
        {this.state.showLogs && button('Up', false, this.goUp)}
        {this.state.showLogs && button('Down', false, this.goDown)}
        {button('Config', this.state.showConfig, () => this.setState({ showConfig: !this.state.showConfig }))}
        {button('Logs', this.state.showLogs, () => this.setState({ showLogs: !this.state.showLogs }))}
        {button('Done', false, () => this.props.actions.adminActions.disableAdminMode())}
      </div>
    )
  }

  config() {
    if (!this.props.admin.adminMode || !this.state.showConfig) {
      return null
    }

    return (
      <div className={CSS.configOverlay}>
        {OPTION_DEFINITIONS.map((option, i) => {
          if (config[option.name] != null)
            return <div key={i}>{`${option.name} : ${config[option.name]}`}</div>
        })}
      </div>
    )
  }

  render() {
    const fontSize = config.logFontSize
    const lineHeight = config.logFontSize + LINE_SPACING
    const backgroundColor = `rgba(0,0,0,${this.props.admin.adminMode ? 0.5 : 0})`

    return (
      <div className={CSS.logOverlay} style={{ fontSize, lineHeight, backgroundColor }}>
        <div className={`${CSS.area} ${CSS.topLeft}`} onClick={this.clickHandler} />
        <div className={`${CSS.area} ${CSS.topRight}`} onClick={this.clickHandler} />
        {/* <div className={`${CSS.area} ${CSS.bottomLeft}`} onClick={this.clickHandler} />
        <div className={`${CSS.area} ${CSS.bottomRight}`} onClick={this.clickHandler} /> */}
        {this.adminButtons()}
        {this.logs()}
        {this.config()}
      </div>
    )
  }
}

function mapStateToProps(state) {
  return {
    admin: state.admin,
  }
}

function mapDispatchToProps(dispatch) {
  return {
    actions: {
      adminActions: bindActionCreators(adminActions, dispatch),
    }
  }
}

export default connect(mapStateToProps, mapDispatchToProps)(AdminContainer)
