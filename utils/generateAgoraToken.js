const { RtcRole, RtcTokenBuilder } = require('agora-access-token');

function generateRtcToken(channelName, uid, role = 'subscriber') {
  console.log('generateRtcToken called with:', { channelName, uid, role });

  const appId = process.env.AGORA_APP_ID;
  const appCertificate = process.env.AGORA_CERTIFICATE;

  console.log('Using AppID:', appId);
  console.log('Cert length:', appCertificate?.length);

  const agoraRole = role === 'publisher' ? RtcRole.PUBLISHER : RtcRole.SUBSCRIBER;
  const expirationTimeInSeconds = 3600;
  const currentTimestamp = Math.floor(Date.now() / 1000);
  const privilegeExpiredTs = currentTimestamp + expirationTimeInSeconds;

  const uidNumber = Number(uid) || 0;

  const token = RtcTokenBuilder.buildTokenWithUid(
    appId,
    appCertificate,
    channelName,
    uidNumber,
    agoraRole,
    privilegeExpiredTs
  );

  console.log('Token (first 20 chars):', token?.slice(0, 20));
  return token;
}

module.exports = generateRtcToken;
