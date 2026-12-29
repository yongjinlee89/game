/* 모음 서버가 꺼지면 켜 둔 게임 서버도 함께 끝난다 */
process.stdin.on('end', () => process.exit()).on('error', () => process.exit()).resume();
