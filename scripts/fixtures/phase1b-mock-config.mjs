// Imported only by the explicit test build's resolver. Never a public runtime switch.
export async function requestContext() {
  const inactive=Object.freeze({enabled:false,policyVersion:null,send:null});
  if(location.protocol!=='http:'||location.hostname!=='127.0.0.1')return inactive;
  const response=await fetch('/__wasla_mock__/capability',{cache:'no-store'});
  if(!response.ok)return inactive;
  const capability=await response.json();
  if(capability.mode!=='synthetic-test-only'||capability.origin!==location.origin)return inactive;
  return Object.freeze({
    enabled:true,policyVersion:'synthetic-policy-v1',
    example:Object.freeze({name:'Synthetic Example',email:'wasla@example.invalid',business:'Synthetic Example Co',country:'EG',phone:''}),
    async send(payload,{key}) {
      if(payload.name!=='Synthetic Example'||payload.email!=='wasla@example.invalid'||!['Synthetic Example Co',null].includes(payload.business)||![null,'+999000000000'].includes(payload.phone)) return {status:422,fields:{synthetic:'synthetic'}};
      const result=await fetch('/__wasla_mock__/requests',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify(payload),signal:AbortSignal.timeout(5000)});
      return {...await result.json(),status:result.status};
    },
  });
}
