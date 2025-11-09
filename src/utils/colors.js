

const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  
  black: '\x1b[30m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  gray: '\x1b[90m',
};

function green(text) {
  return `${colors.green}${text}${colors.reset}`;
}

function red(text) {
  return `${colors.red}${text}${colors.reset}`;
}

function yellow(text) {
  return `${colors.yellow}${text}${colors.reset}`;
}

function blue(text) {
  return `${colors.blue}${text}${colors.reset}`;
}

function cyan(text) {
  return `${colors.cyan}${text}${colors.reset}`;
}

function gray(text) {
  return `${colors.gray}${text}${colors.reset}`;
}

function bold(text) {
  return `${colors.bright}${text}${colors.reset}`;
}

function dim(text) {
  return `${colors.dim}${text}${colors.reset}`;
}

/**
 * Status indicators
 */
function success(text) {
  return `${green('✓')} ${text}`;
}

function error(text) {
  return `${red('✗')} ${text}`;
}

function warning(text) {
  return `${yellow('⚠')} ${text}`;
}

function info(text) {
  return `${blue('ℹ')} ${text}`;
}

function pending(text) {
  return `${yellow('⏳')} ${text}`;
}

module.exports = {
  colors,
  green,
  red,
  yellow,
  blue,
  cyan,
  gray,
  bold,
  dim,
  success,
  error,
  warning,
  info,
  pending
};