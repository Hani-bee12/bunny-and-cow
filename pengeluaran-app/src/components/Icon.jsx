import home from 'pixelarticons/svg/home.svg?raw'
import receipt from 'pixelarticons/svg/receipt.svg?raw'
import target from 'pixelarticons/svg/target.svg?raw'
import wallet from 'pixelarticons/svg/wallet.svg?raw'
import menu from 'pixelarticons/svg/grid-2x2-2.svg?raw'
import chat from 'pixelarticons/svg/message-text.svg?raw'
import camera from 'pixelarticons/svg/camera.svg?raw'
import paste from 'pixelarticons/svg/clipboard.svg?raw'
import transfer from 'pixelarticons/svg/arrows-horizontal.svg?raw'
import sound from 'pixelarticons/svg/volume-2.svg?raw'
import mute from 'pixelarticons/svg/volume-x.svg?raw'
import theme from 'pixelarticons/svg/brush.svg?raw'
import calendar from 'pixelarticons/svg/calendar-2.svg?raw'
import chart from 'pixelarticons/svg/chart-bar-big.svg?raw'
import party from 'pixelarticons/svg/party-popper.svg?raw'
import settings from 'pixelarticons/svg/settings-cog.svg?raw'
import phone from 'pixelarticons/svg/smartphone.svg?raw'
import download from 'pixelarticons/svg/download.svg?raw'
import plus from 'pixelarticons/svg/plus.svg?raw'
import trash from 'pixelarticons/svg/trash.svg?raw'
import pencil from 'pixelarticons/svg/pencil.svg?raw'
import close from 'pixelarticons/svg/close.svg?raw'
import check from 'pixelarticons/svg/check.svg?raw'
import left from 'pixelarticons/svg/chevron-left.svg?raw'
import right from 'pixelarticons/svg/chevron-right.svg?raw'
import down from 'pixelarticons/svg/chevron-down.svg?raw'
import up from 'pixelarticons/svg/chevron-up.svg?raw'
import search from 'pixelarticons/svg/search.svg?raw'
import bell from 'pixelarticons/svg/bell.svg?raw'
import coins from 'pixelarticons/svg/coins.svg?raw'
import heart from 'pixelarticons/svg/heart.svg?raw'
import fire from 'pixelarticons/svg/fire.svg?raw'
import inbox from 'pixelarticons/svg/inbox.svg?raw'
import send from 'pixelarticons/svg/send.svg?raw'
import repeat from 'pixelarticons/svg/repeat.svg?raw'
import leaf from 'pixelarticons/svg/leaf.svg?raw'
import users from 'pixelarticons/svg/users.svg?raw'
import goal from 'pixelarticons/svg/flag.svg?raw'
import form from 'pixelarticons/svg/note.svg?raw'
import copy from 'pixelarticons/svg/copy.svg?raw'
import warn from 'pixelarticons/svg/warning-diamond.svg?raw'
import arrowDown from 'pixelarticons/svg/arrow-down.svg?raw'
import arrowUp from 'pixelarticons/svg/arrow-up.svg?raw'

import lock from 'pixelarticons/svg/lock.svg?raw'
import user from 'pixelarticons/svg/user.svg?raw'
import card from 'pixelarticons/svg/credit-card.svg?raw'
import scale from 'pixelarticons/svg/link.svg?raw'
import upload from 'pixelarticons/svg/upload.svg?raw'
import cloud from 'pixelarticons/svg/cloud.svg?raw'
import scissors from 'pixelarticons/svg/scissors.svg?raw'
import trophy from 'pixelarticons/svg/trophy.svg?raw'
import shield from 'pixelarticons/svg/shield.svg?raw'
import star from 'pixelarticons/svg/star.svg?raw'
import crown from 'pixelarticons/svg/crown.svg?raw'

const SET = { lock, user, card, scale, upload, cloud, scissors, trophy, shield, star, crown, home, receipt, target, wallet, menu, chat, camera, paste, transfer, sound, mute, theme, calendar, chart, party, settings, phone, download, plus, trash, pencil, close, check, left, right, down, up, search, bell, coins, heart, fire, inbox, send, repeat, leaf, users, goal, form, copy, warn, arrowDown, arrowUp }

export default function Icon({ name, size = 22, className = '' }) {
  return <span className={`icon ${className}`} aria-hidden="true" style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: SET[name] || '' }} />
}
export function Head({ icon, children, side, first }) {
  return (
    <div className={`section-head ${first ? 'first' : ''}`}>
      <h3><Icon name={icon} size={24} />{children}</h3>
      {side}
    </div>
  )
}
