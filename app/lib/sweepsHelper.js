import { SWEEPS_RESPONSE_VALUES, SWEEPS_ERRORS, SWEEPS_PLAY_STATES } from '../lib/constants'
import config from 'exm-config'
import React from 'react'

/*
 * Takes the current sweepstakes redux state and determines if there is any play result data.
 */
function playDataExists(sweepsState) {
  return sweepsState && !!sweepsState.playResult
}


/* 
 * Takes the result of a call to sweepstakes play service and determines if it is a win.
 */
export function isSweepsWinRes(res) {
  return (
    res &&
    res.Response === SWEEPS_RESPONSE_VALUES.SUCCESS &&
    res.Payload &&
    res.Payload.HasWon
  )
}


/*
 * Takes the current sweepstakes redux state and determines if the current play result is a win.
 */
export function isSweepsWin(sweepsState) {
  return (
    playDataExists(sweepsState) &&
    isSweepsWinRes(sweepsState.playResult)
  )
}


/* 
 * Takes the result of a call to sweepstakes play service and determines if it is a loss.
 */
export function isSweepsLoseRes(res) {
  return (
    res &&
    res.Response === SWEEPS_RESPONSE_VALUES.SUCCESS &&
    res.Payload &&
    !res.Payload.HasWon
  )
}


/*
 * Takes the current sweepstakes redux state and determines if the current play result is a loss.
 */
export function isSweepsLose(sweepsState) {
  return (
    playDataExists(sweepsState) &&
    isSweepsLoseRes(sweepsState.playResult)
  )
}


/*
 * Takes the current sweepstakes redux state and determines if the play result is a special case (e.g. casino closed).
 */
export function isSweepsSpecial(sweepsState) {
  return (
    playDataExists(sweepsState) &&
    sweepsState.playResult.Response === SWEEPS_RESPONSE_VALUES.ERROR
  )
}


/*
 * Takes the current sweepstakes redux state and determines if the play result is a special case (e.g. casino closed)
 * that mataches the code passed in.
 */
export function isSweepsSpecialCode(sweepsState, code) {
  return (
    isSweepsSpecial(sweepsState) &&
    isSweepsResSpecialCode(sweepsState.playResult, code)
  )
}


/*
 * Takes the result of a call to the sweepstakes play service and determines if it's a special case that matches
 * the code passed in.
 */
export function isSweepsResSpecialCode(playResult, errorCode) {
  return (
    playResult && 
    playResult.Response === SWEEPS_RESPONSE_VALUES.ERROR &&
    playResult.Payload.Code === errorCode
  )
}


/*
 * Takes the current sweeps redux state and determines if the game is visible (e.g. not hidden by server setting).
 */
export function sweepsVisible(sweepsState) {
  return (
    playDataExists(sweepsState) &&
    sweepsState.playResult.IsHidden === false
  )
}


/* Takes the current sweeps state and shows the enrollment button if the last play result shows they were not enrolled
 * and there is currently no successfull enrollment result. This ensures that once the user has successfully enrolled
 * and closed the enrollment dialog, that the "enroll now" button goes away. */
export function showEnrollmentButton(sweepsState) {
  return (
    isSweepsSpecialCode(sweepsState, SWEEPS_ERRORS.ROOM_NOT_ENROLLED) &&
    !(sweepsState.enrollResult && sweepsState.enrollResult.Response === SWEEPS_RESPONSE_VALUES.SUCCESS)
  )
}


/*
 * Takes the current sweeps redux state and determines if the caisno is closed.
 */
export function casinoClosed(sweepsState) {
  return isSweepsSpecialCode(sweepsState, SWEEPS_ERRORS.CASINO_CLOSED)
}

/*
 * Takes the current sweeps redux state and determines if the game is currently disabled.
 */
export function sweepsPaused(sweepsState) {
  return isSweepsSpecialCode(sweepsState, SWEEPS_ERRORS.SWEEPSTAKES_PAUSED)
}


/*
 * Takes the current sweeps redux state and determines if the game is currently disabled.
 */
export function sweepsDisabled(sweepsState) {
  return isSweepsSpecialCode(sweepsState, SWEEPS_ERRORS.SWEEPSTAKES_DISABLED)
}


/*
 * Takes the current sweeps redux state and determines if an underage guest was the last to try playing.
 */
export function isUnderageGuest(sweepsState) {
  return isSweepsSpecialCode(sweepsState, SWEEPS_ERRORS.UNDERAGE_GUEST)
}

// todo: remove this and add a thing for the PP icon in the upper left
export function showSweepsBanner(sweepsState) {
  return sweepsState.enabled && config.sweepsBanner
}


/*
 * Whether the play queue item is playable or currently being played.
 */
export function isCurrentPlay(play) {
  return play.state === SWEEPS_PLAY_STATES.READY || play.state === SWEEPS_PLAY_STATES.REQUEST_IN_FLIGHT
}


/*
 * Gets the next item in the sweepstakes play queue that is either playable or currently being played
 */
export function getPlayQueueTop(playQueue) {
  return playQueue.find(p => isCurrentPlay(p))
}


/*
 * Whether or not the sweepstakes play session is over, i.e. if one of the plays was successful.
 */
export function sweepsSessionDone(playQueue) {
  return playQueue.filter(p => p.state === SWEEPS_PLAY_STATES.PLAYED).length > 0
}


export const newlineToBr = (string) => {
  if (!string) return null;
  const out = `${string}`.replace("\\n", "\n").split("\n").map((item, i) => {
    return <div key={`newlineToBr.${string}.${i}`}>{item}</div>;
  });
  return (
    <div>{out}</div>
  );
}